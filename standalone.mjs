import fs from "node:fs";
const read = (name) => fs.readFileSync("dist/" + name, "utf8");
const url = (file, type) =>
  "data:" +
  type +
  ";base64," +
  fs.readFileSync("dist/" + file).toString("base64");
const photos = Array.from({ length: 20 }, (_, i) =>
  url(i + ".jpg", "image/jpeg"),
);
const html = read("index.html")
  .replace("/icon.svg", url("icon.svg", "image/svg+xml"))
  .replace(
    /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/,
    (_, name) =>
      "<style>" +
      read(name).replace(
        /url\(\/([^)]+)\)/g,
        (_, f) => "url(" + url(f, "font/woff2") + ")",
      ) +
      "</style>",
  )
  .replace(
    /<script[^>]*src="\/([^"]+)"[^>]*><\/script>/,
    (_, name) =>
      '<script type="module">window.skillImages=' +
      JSON.stringify(photos) +
      ";" +
      read(name).replaceAll("</script", "<\\/script") +
      "</script>",
  );
fs.writeFileSync("SkillSwap.html", html);
