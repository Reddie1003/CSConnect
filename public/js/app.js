document.addEventListener("DOMContentLoaded", function () {
  const btn = document.getElementById("profileBtn");
  const menu = document.getElementById("profileMenu");
  if (!btn || !menu) return;

  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    menu.classList.toggle("open");
  });

  document.addEventListener("click", function () {
    menu.classList.remove("open");
  });

  menu.addEventListener("click", function (e) {
    e.stopPropagation();
  });
});

// Show the chosen filename under any styled .file-picker control.
document.addEventListener("change", function (e) {
  if (!e.target.matches(".file-picker input[type='file']")) return;
  const picker = e.target.closest(".file-picker");
  let out = picker.querySelector(".file-picker-filename");
  if (!out) {
    out = document.createElement("div");
    out.className = "file-picker-filename";
    picker.appendChild(out);
  }
  out.textContent = e.target.files.length ? e.target.files[0].name : "";
});
