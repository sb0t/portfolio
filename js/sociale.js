const gallery = document.querySelector(".gallery");
const graphic = document.getElementById("graphic");
const mockup = document.getElementById("mockup");

gallery.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn")) {
        graphic.classList.toggle("btn");
        mockup.classList.toggle("btn");
    }
})