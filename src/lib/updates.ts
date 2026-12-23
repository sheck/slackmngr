import { app } from "./app.svelte"

export function watchForUpdates() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return

  let reloading = false
  const offer = (worker: ServiceWorker) =>
    (app.update = () => {
      reloading = true
      worker.postMessage({ type: "SKIP_WAITING" })
    })

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) location.reload()
  })

  void navigator.serviceWorker
    .register("./service-worker.js")
    .then((registration) => {
      if (registration.waiting && navigator.serviceWorker.controller)
        offer(registration.waiting)

      registration.addEventListener("updatefound", () => {
        const worker = registration.installing
        worker?.addEventListener("statechange", () => {
          // With no controller this is the first install, not an update.
          if (
            worker.state === "installed" &&
            navigator.serviceWorker.controller
          )
            offer(worker)
        })
      })

      // An installed app can stay open for days without loading the page again.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible")
          registration.update().catch(() => {})
      })
    })
    .catch((error) => console.error("Service worker failed", error))
}
