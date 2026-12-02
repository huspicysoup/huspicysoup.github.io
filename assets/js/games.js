/*
  Game list for the "Games" grid.
  To add a new game, copy the Pop a Planet entry, put its images in
  assets/games/<slug>/ and fill in the fields. Leave a link out (or set it to "")
  if that store page isn't live yet; the button is then hidden.

  status: "live" | "beta" | "soon"
*/
window.GAMES = [
  {
    slug: "pop-a-planet",
    title: "Pop a Planet!",
    subtitle: "Idle Ball Miner",
    tagline: "Bounce, dig & blow up planets",
    status: "live",
    year: 2026,
    genre: "idle / arcade",
    platforms: ["iOS"],
    icon: "assets/games/pop-a-planet/icon.webp",
    art: "assets/games/pop-a-planet/shot-bounce.webp",
    accent: "#ffd84a",
    links: {
      appStore: "https://apps.apple.com/app/id6838529060",
      googlePlay: "",
      privacy: "https://sites.google.com/view/popaplanet-privacy-huspicysoup"
    },
    more: "#pop-a-planet"
  }
];
