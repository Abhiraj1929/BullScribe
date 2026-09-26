export default function manifest() {
  return {
    name: "BullScribe",
    short_name: "BullScribe",
    description: "AI Stock Research & Recommendations",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#005f56",
    icons: [
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
