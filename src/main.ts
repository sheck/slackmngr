import "@fontsource-variable/bricolage-grotesque/wght.css"
import "./app.css"
import { mount } from "svelte"
import App from "./App.svelte"
import { app } from "./lib/app.svelte"
import { watchForUpdates } from "./lib/updates"

mount(App, { target: document.getElementById("root")! })
void app.start()
watchForUpdates()
