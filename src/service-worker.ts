/// <reference lib="webworker" />
import { cacheNames, clientsClaim } from "workbox-core"
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from "workbox-precaching"
import { NavigationRoute, registerRoute } from "workbox-routing"

declare const self: ServiceWorkerGlobalScope

// Version 1 reloads the moment someone taps its Reload button, often before this
// worker has taken over. They'd get version 1 again, or a blank page once its
// files are cleared away, so load the page again from here. This has to come
// before Workbox's own listeners, which do the clearing.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheNames.precache)
      const files = await cache.keys()
      const fromVersion1 = files.some((f) => f.url.includes("/static/js/main."))
      if (!fromVersion1) return
      await self.clients.claim()
      const pages = await self.clients.matchAll({ type: "window" })
      // Not awaited: the pages can't load until this event is over.
      for (const page of pages) page.navigate(page.url).catch(() => {})
    })()
  )
})

clientsClaim()
cleanupOutdatedCaches()

precacheAndRoute(self.__WB_MANIFEST)

registerRoute(
  new NavigationRoute(createHandlerBoundToURL("index.html"), {
    denylist: [/\/[^/?]+\.[^/]+$/],
  })
)

// Version 1 kept icons in a cache of their own.
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.delete("images"))
})

// A new version waits until someone taps Reload. The Reload button in version 1
// sends this same message, so people can't update from it without this.
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") void self.skipWaiting()
})
