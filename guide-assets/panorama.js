(function () {
  var el = document.getElementById("chania-pano");
  var status = document.getElementById("pano-status");
  if (!el) return;

  function fail(message) {
    if (status) {
      status.textContent = message;
      status.classList.remove("is-hidden");
    }
  }

  if (typeof pannellum === "undefined") {
    fail("360° viewer unavailable. The full panorama is shown above.");
    return;
  }

  var fallback = el.querySelector(".pano-fallback");
  if (fallback) fallback.remove();

  try {
    var viewer = pannellum.viewer("chania-pano", {
      type: "equirectangular",
      panorama: "/guide-assets/panorama/chania-harbour-360.jpg",
      autoLoad: true,
      showControls: true,
      compass: false,
      draggable: true,
      mouseZoom: false,
      hfov: 100,
      minHfov: 50,
      maxHfov: 120,
      yaw: 20,
      pitch: -8
    });
    viewer.on("load", function () {
      if (status) status.classList.add("is-hidden");
    });
    viewer.on("error", function () {
      fail("Could not load the 360° view. Please refresh and try again.");
    });
  } catch (err) {
    fail("360° viewer unavailable. Please refresh and try again.");
  }
})();
