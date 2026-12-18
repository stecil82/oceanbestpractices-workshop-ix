(function () {
  var form = document.getElementById('workshop-registration-form');
  if (!form) return;

  var errorBox = document.getElementById('reg-error');
  var successBox = document.getElementById('reg-success');
  var submitBtn = form.querySelector('.reg-submit');

  function countWords(text) {
    var t = text.trim();
    return t ? t.split(/\s+/).length : 0;
  }

  // Live word counters for textareas with a word limit
  form.querySelectorAll('textarea[data-max-words]').forEach(function (ta) {
    var max = parseInt(ta.getAttribute('data-max-words'), 10);
    var counter = ta.parentNode.querySelector('.reg-counter');
    function update() {
      var n = countWords(ta.value);
      if (counter) {
        counter.textContent = n + ' / ' + max + ' words';
        counter.classList.toggle('over', n > max);
      }
    }
    ta.addEventListener('input', update);
    update();
  });

  function showError(messages) {
    errorBox.innerHTML = '';
    var p = document.createElement('p');
    p.textContent = 'Please check the form:';
    errorBox.appendChild(p);
    var ul = document.createElement('ul');
    messages.forEach(function (m) {
      var li = document.createElement('li');
      li.textContent = m;
      ul.appendChild(li);
    });
    errorBox.appendChild(ul);
    errorBox.hidden = false;
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function validate() {
    var messages = [];
    form.querySelectorAll('.reg-invalid').forEach(function (el) {
      el.classList.remove('reg-invalid');
    });

    form.querySelectorAll('input[required]:not([type=checkbox]), select[required], textarea[required]').forEach(function (el) {
      if (!el.checkValidity()) {
        el.classList.add('reg-invalid');
        var label = form.querySelector('label[for="' + el.id + '"]');
        var name = label ? label.textContent.replace('*', '').trim() : el.name;
        messages.push(el.type === 'email' && el.value ? 'Enter a valid email address.' : name + ' is required.');
      }
    });

    form.querySelectorAll('[data-required-group]').forEach(function (group) {
      if (!group.querySelector('input:checked')) {
        group.classList.add('reg-invalid');
        messages.push('Select at least one option for ' + group.getAttribute('data-required-group') + '.');
      }
    });

    form.querySelectorAll('textarea[data-max-words]').forEach(function (ta) {
      var max = parseInt(ta.getAttribute('data-max-words'), 10);
      if (countWords(ta.value) > max) {
        ta.classList.add('reg-invalid');
        messages.push('The rationale must be ' + max + ' words or fewer.');
      }
    });

    var consent = form.querySelector('input[name="Consent"]');
    if (consent && !consent.checked) {
      consent.closest('.reg-choice').classList.add('reg-invalid');
      messages.push('Please agree to the use of your information to complete pre-registration.');
    }
    return messages;
  }

  // Join repeated fields (checkbox groups) into one readable value per question
  function collect() {
    var data = {};
    new FormData(form).forEach(function (value, key) {
      if (value === '') return;
      data[key] = data[key] ? data[key] + ', ' + value : value;
    });
    return data;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorBox.hidden = true;

    if (form.getAttribute('data-configured') !== 'true') {
      showError(['Pre-registration is not open yet.']);
      return;
    }

    var messages = validate();
    if (messages.length) {
      showError(messages);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(collect())
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          if (!res.ok) {
            var errs = (body.errors || []).map(function (x) { return x.message; });
            throw new Error(errs.join(' ') || 'The server returned an error.');
          }
        });
      })
      .then(function () {
        form.hidden = true;
        successBox.hidden = false;
        successBox.focus();
        successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      })
      .catch(function (err) {
        showError([
          'Your pre-registration could not be sent: ' + err.message,
          'Please try again, or email workshops@oceanbestpractices.org.'
        ]);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit pre-registration';
      });
  });
})();
