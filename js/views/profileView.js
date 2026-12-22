/**
 * Scan2Farm AI - User Profile & Edit Profile View
 * Allows viewing and editing ONLY the four personal details:
 *   1. Full Name
 *   2. Phone Number
 *   3. Location (Village/City and District)
 *   4. Address
 */
window.Scan2Farm = window.Scan2Farm || {};
window.Scan2Farm.views = window.Scan2Farm.views || {};

(function () {
  let isEditing = false;

  function esc(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getInitials(name) {
    const parts = String(name || 'F').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'F';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  window.Scan2Farm.views.profile = {
    resetMode: function () {
      isEditing = false;
    },

    render: function () {
      const ic = window.Scan2Farm.icon;
      const t = window.Scan2Farm.t;
      const user = window.Scan2Farm.authService.getCurrentUser();
      if (!user) return '';

      const initials = getInitials(user.fullName);
      const updatedLabel = user.updatedAt
        ? new Date(user.updatedAt).toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '';

      if (isEditing) {
        return '' +
          '<div class="section-header">' +
          '  <div>' +
          '    <div class="eyebrow">' + ic('edit', 13) + ' ' + t('profile_edit_eyebrow') + '</div>' +
          '    <h2 class="page-title">' + t('profile_edit_title') + '</h2>' +
          '    <p class="page-subtitle">' + t('profile_edit_sub') + '</p>' +
          '  </div>' +
          '</div>' +

          '<div class="profile-layout">' +
          '  <form class="card card-elevated" id="profile-edit-form" novalidate>' +
          '    <div class="profile-header-band mb-18">' +
          '      <div class="profile-avatar">' + esc(initials) + '</div>' +
          '      <div>' +
          '        <h3 style="margin:0;color:var(--primary-ink);font-size:1.25rem">' + esc(user.fullName) + '</h3>' +
          '        <div class="text-sm text-muted">' + t('profile_edit_eyebrow') + '</div>' +
          '      </div>' +
          '    </div>' +

          '    <div class="form-grid" style="grid-template-columns:1fr 1fr">' +
          '      <div class="form-group">' +
          '        <label for="prof-name">' + t('profile_full_name') + '</label>' +
          '        <input id="prof-name" class="form-control" type="text" value="' + esc(user.fullName) + '" required>' +
          '        <div class="field-error" id="err-prof-fullName"></div>' +
          '      </div>' +
          '      <div class="form-group">' +
          '        <label for="prof-phone">' + t('profile_phone') + '</label>' +
          '        <input id="prof-phone" class="form-control" type="tel" inputmode="numeric" maxlength="14" value="' + esc(user.phone) + '" required>' +
          '        <div class="field-error" id="err-prof-phone"></div>' +
          '      </div>' +
          '      <div class="form-group" style="grid-column:1/-1">' +
          '        <label for="prof-location">' + t('profile_location') + '</label>' +
          '        <input id="prof-location" class="form-control" type="text" value="' + esc(user.location) + '" required>' +
          '        <div class="field-error" id="err-prof-location"></div>' +
          '      </div>' +
          '      <div class="form-group" style="grid-column:1/-1">' +
          '        <label for="prof-address">' + t('profile_address') + '</label>' +
          '        <textarea id="prof-address" class="form-control auth-textarea" rows="3" required>' + esc(user.address) + '</textarea>' +
          '        <div class="field-error" id="err-prof-address"></div>' +
          '      </div>' +
          '    </div>' +

          '    <div class="flex-row mt-18">' +
          '      <button type="submit" class="btn btn-primary btn-lg">' + ic('checkCircle', 18) + ' ' + t('btn_save_changes') + '</button>' +
          '      <button type="button" class="btn btn-secondary btn-lg" id="btn-cancel-edit">' + t('btn_cancel') + '</button>' +
          '    </div>' +
          '  </form>' +
          '</div>';
      }

      return '' +
        '<div class="section-header">' +
        '  <div>' +
        '    <div class="eyebrow">' + ic('user', 13) + ' ' + t('profile_eyebrow') + '</div>' +
        '    <h2 class="page-title">' + t('profile_title') + '</h2>' +
        '    <p class="page-subtitle">' + t('profile_sub') + '</p>' +
        '  </div>' +
        '  <div class="flex-row">' +
        '    <button class="btn btn-primary" id="btn-edit-profile">' + ic('edit', 16) + ' ' + t('btn_edit_profile') + '</button>' +
        '    <button class="btn btn-danger-soft" id="btn-profile-logout">' + ic('logOut', 16) + ' ' + t('btn_logout') + '</button>' +
        '  </div>' +
        '</div>' +

        '<div class="profile-layout">' +
        '  <div class="card card-elevated">' +
        '    <div class="profile-header-band mb-18">' +
        '      <div class="profile-avatar">' + esc(initials) + '</div>' +
        '      <div style="flex:1;min-width:0">' +
        '        <h3 style="margin:0;color:var(--primary-ink);font-size:1.38rem">' + esc(user.fullName) + '</h3>' +
        '        <div class="text-sm text-muted" style="margin-top:2px">' + ic('mapPin', 14) + ' ' + esc(user.location) + '</div>' +
        '      </div>' +
        '      <span class="badge badge-high">' + ic('checkCircle', 12) + ' ' + t('profile_registered_badge') + '</span>' +
        '    </div>' +

        '    <div class="profile-details-grid">' +
        '      <div class="profile-detail-card">' +
        '        <div class="profile-detail-label">' + ic('user', 15) + ' ' + t('profile_full_name') + '</div>' +
        '        <div class="profile-detail-value">' + esc(user.fullName) + '</div>' +
        '      </div>' +
        '      <div class="profile-detail-card">' +
        '        <div class="profile-detail-label">' + ic('phone', 15) + ' ' + t('profile_phone') + '</div>' +
        '        <div class="profile-detail-value">' + esc(user.phone) + '</div>' +
        '      </div>' +
        '      <div class="profile-detail-card">' +
        '        <div class="profile-detail-label">' + ic('mapPin', 15) + ' ' + t('profile_location') + '</div>' +
        '        <div class="profile-detail-value">' + esc(user.location) + '</div>' +
        '      </div>' +
        '      <div class="profile-detail-card">' +
        '        <div class="profile-detail-label">' + ic('home', 15) + ' ' + t('profile_address') + '</div>' +
        '        <div class="profile-detail-value">' + esc(user.address) + '</div>' +
        '      </div>' +
        '    </div>' +

        (updatedLabel
          ? '<div class="text-xs text-muted mt-18">' + t('profile_last_saved') + ': ' + esc(updatedLabel) + '</div>'
          : '') +
        '  </div>' +
        '</div>';
    },

    bind: function () {
      const editBtn = document.getElementById('btn-edit-profile');
      if (editBtn) {
        editBtn.addEventListener('click', function () {
          isEditing = true;
          window.Scan2Farm.renderCurrentView();
        });
      }

      const logoutBtn = document.getElementById('btn-profile-logout');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
          window.Scan2Farm.logout();
        });
      }

      const cancelBtn = document.getElementById('btn-cancel-edit');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', function () {
          isEditing = false;
          window.Scan2Farm.renderCurrentView();
        });
      }

      const editForm = document.getElementById('profile-edit-form');
      if (editForm) {
        editForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const user = window.Scan2Farm.authService.getCurrentUser();
          if (!user) return;

          const fields = {
            fullName: document.getElementById('prof-name'),
            phone: document.getElementById('prof-phone'),
            location: document.getElementById('prof-location'),
            address: document.getElementById('prof-address')
          };

          Object.keys(fields).forEach(function (k) {
            fields[k].classList.remove('is-invalid');
            const err = document.getElementById('err-prof-' + k);
            if (err) err.textContent = '';
          });

          const res = window.Scan2Farm.authService.updateProfile(user.id, {
            fullName: fields.fullName.value,
            phone: fields.phone.value,
            location: fields.location.value,
            address: fields.address.value
          });

          if (!res.ok) {
            if (res.errors) {
              Object.keys(res.errors).forEach(function (k) {
                if (fields[k]) fields[k].classList.add('is-invalid');
                const err = document.getElementById('err-prof-' + k);
                if (err) err.textContent = res.errors[k];
              });
            }
            window.Scan2Farm.toast(res.error || 'Could not save changes.', 'error');
            return;
          }

          isEditing = false;
          window.Scan2Farm.toast('Profile updated and saved successfully!', 'success');
          window.Scan2Farm.renderCurrentView();
        });
      }
    }
  };
})();
