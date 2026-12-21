// Added to the hub by the brand hubs app (app/src/index.js): a Log out button for people who entered a code,
// or a link back to every brand for the owner. data-role on this script says which.
(function () {
  var role = document.currentScript && document.currentScript.getAttribute('data-role');
  var below = document.querySelector('#rail .below') || document.querySelector('.below');
  if (!below || (role !== 'owner' && role !== 'view' && role !== 'edit')) return;
  // A row of its own under Quick downloads.
  below.style.flexWrap = 'wrap';
  function place(el) { el.style.flex = '1 0 100%'; below.append(el); }
  if (role === 'owner') {
    var a = document.createElement('a');
    a.href = '/owner'; a.textContent = 'All brands';
    place(a);
    return;
  }
  // The form sits outside the rail, so the button is styled like the rail's other buttons.
  var form = document.createElement('form');
  form.method = 'post'; form.action = 'lock'; form.id = 'hubLock'; form.hidden = true;
  document.body.append(form);
  var button = document.createElement('button');
  button.type = 'submit'; button.setAttribute('form', 'hubLock'); button.textContent = 'Log out';
  place(button);
})();
