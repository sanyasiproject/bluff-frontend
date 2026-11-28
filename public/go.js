// invite pages (/i/<kind>/<CODE>): jump straight to the room named in <meta name="go"> (same site only)
(function () {
  var m = document.querySelector('meta[name="go"]');
  var to = m && m.getAttribute('content');
  if (to && to.charAt(0) === '/' && to.charAt(1) !== '/') location.replace(to);
})();
