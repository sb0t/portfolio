fetch("../data/installs.json")
  .then(r => r.json())
  .then(({ total }) => {
    document.getElementById("installs").textContent = total.toLocaleString("en-US");
  })
  .catch(() => {});