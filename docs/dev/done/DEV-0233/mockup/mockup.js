// Page controls only: the theme on the root element, the width of the first section's frames, and Compare to today.
(function () {
  var root = document.documentElement;
  var body = document.body;
  document.querySelectorAll('input[name="theme"]').forEach(function (input) {
    input.addEventListener('change', function () {
      if (input.checked) root.setAttribute('data-theme', input.value);
    });
  });
  document.querySelectorAll('input[name="width"]').forEach(function (input) {
    input.addEventListener('change', function () {
      if (input.checked) body.setAttribute('data-width', input.value);
    });
  });
  document.getElementById('compare-switch').addEventListener('change', function (event) {
    body.classList.toggle('is-compare', event.target.checked);
  });
})();
