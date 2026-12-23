class Router {
  path = $state(read())

  constructor() {
    window.addEventListener("hashchange", () => (this.path = read()))
  }

  go(path: string) {
    location.hash = `#${path}`
  }

  replace(path: string) {
    history.replaceState(null, "", `#${path}`)
    this.path = path
  }
}

function read() {
  return location.hash.replace(/^#\/?/, "/") || "/"
}

export const router = new Router()
