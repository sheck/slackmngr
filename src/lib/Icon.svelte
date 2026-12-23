<script lang="ts">
  const PATHS = {
    back: "M15 5l-7 7 7 7",
    next: "M9 5l7 7-7 7",
    grip: "M5 9h14M5 15h14",
    sliders:
      "M4 7h10M18 7h2M4 17h2M10 17h10M18 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM10 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
    moon: "M21 14.5A9 9 0 0 1 9.5 3a9 9 0 1 0 11.5 11.5z",
  }
  let { name, size = 24 }: { name: keyof typeof PATHS; size?: number } =
    $props()
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill={name === "moon" ? "currentColor" : "none"}
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d={PATHS[name]} />
</svg>
