fetch("../data/installs.json")
  .then(r => r.json())
  .then(({ total }) => {
    document.getElementById("installs").textContent = total.toLocaleString("en-US");
  })
  .catch(() => {});

const CFG = {
  hfov: 90,
  minHfov: 40,
  maxHfov: 110
};

document.querySelectorAll(".pano").forEach(el => {
  const holder = el.querySelector(".viewer");
  const veil = el.querySelector(".veil");
  const exit = el.querySelector(".pano-exit");
  let viewer = null;

  function init() {
    if(viewer) return;
    viewer = pannellum.viewer(holder, {
      type: "equirectangular",
      panorama: el.dataset.pano,
      autoLoad: true,
      compass: false,
      showControls: true,
      showZoomCtrl: true,
      showFullscreenCtrl: true,
      mouseZoom: 'fullscreenonly',
      hfov: CFG.hfov,
      minHfov: CFG.minHfov,
      maxHfov: CFG.maxHfov
    });
  }

  el.addEventListener("pointerenter", init);
  veil.addEventListener("focus", init);
  
  veil.addEventListener("click", () => {
    init();
    el.classList.add("active");
  });
  exit.addEventListener("click", () => el.classList.remove("active"));

  function checkFullscreen() {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    el.classList.toggle("fs", !!fsEl && holder.contains(fsEl));
  }
  document.addEventListener("fullscreenchange", checkFullscreen);
  document.addEventListener("webkitfullscreenchange", checkFullscreen);
});