const app = document.getElementById('app');
const loading = document.getElementById('loading');

const slug = (() => {
  const path = window.location.pathname.split('/').filter(Boolean);
  return path[0] === 'i' ? path[1] : 'minji-junho';
})();

let currentInvite = null;
let audio = null;

function formatDate(iso) {
  return new Date(iso).toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
}

function setNotice(message) {
  const notice = document.getElementById('guestbookNotice');
  if (notice) notice.textContent = message;
}

async function loadInvite() {
  const response = await fetch(`/api/invites/${slug}`);
  if (!response.ok) {
    loading.textContent = '청첩장을 찾을 수 없습니다.';
    return;
  }

  const { invite, expired } = await response.json();
  currentInvite = invite;

  if (expired) {
    const expiredTemplate = document.getElementById('expired-template').content.cloneNode(true);
    app.innerHTML = '';
    app.appendChild(expiredTemplate);
    return;
  }

  renderInvite(invite);
  await loadGuestbook();
}

function renderInvite(invite) {
  app.innerHTML = '';
  const content = document.getElementById('invite-template').content.cloneNode(true);
  app.appendChild(content);

  document.getElementById('heroTitle').textContent = invite.heroTitle;
  document.getElementById('heroSubtitle').textContent = invite.heroSubtitle;
  document.getElementById('weddingInfo').textContent = `${invite.weddingDate} / ${invite.weddingVenue}`;
  document.getElementById('greetingTitle').textContent = invite.greetingTitle;
  document.getElementById('greetingText').textContent = invite.greetingText;
  document.getElementById('familyInfo').textContent = `${invite.groomParents} ${invite.groomName} · ${invite.brideParents} ${invite.brideName}`;
  document.getElementById('weddingDate').textContent = invite.weddingDate;
  document.getElementById('address').textContent = invite.address;

  const mapLink = document.getElementById('mapLink');
  mapLink.href = invite.mapLink;
  document.getElementById('directionsText').textContent = invite.directionsText;

  renderGallery(invite.galleryImages, invite.photoZoomEnabled);
  renderAccounts(invite.accounts);
  setupMusic(invite);
  bindGuestbookForm();
}

function renderGallery(images, canZoom) {
  const gallery = document.getElementById('gallery');
  const modal = document.getElementById('photoModal');
  const modalImage = document.getElementById('modalImage');
  const closeButton = document.getElementById('modalClose');

  images.forEach((src, idx) => {
    const img = document.createElement('img');
    img.src = src;
    img.alt = `갤러리 이미지 ${idx + 1}`;
    if (canZoom) {
      img.addEventListener('click', () => {
        modalImage.src = src;
        modal.classList.remove('hidden');
      });
    } else {
      img.style.cursor = 'default';
    }
    gallery.appendChild(img);
  });

  closeButton.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.classList.add('hidden');
  });
}

function renderAccounts(accounts) {
  const root = document.getElementById('accounts');

  const allAccounts = [
    ...accounts.groom.map((item) => ({ ...item, side: '신랑측' })),
    ...accounts.bride.map((item) => ({ ...item, side: '신부측' }))
  ];

  allAccounts.forEach((account) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'account-item';

    const text = document.createElement('div');
    text.textContent = `${account.side} ${account.bank} ${account.number} (${account.holder})`;

    const button = document.createElement('button');
    button.textContent = '복사';
    button.addEventListener('click', async () => {
      await navigator.clipboard.writeText(account.number);
      setNotice(`${account.side} 계좌번호가 복사되었습니다.`);
      setTimeout(() => setNotice(''), 2000);
    });

    wrapper.append(text, button);
    root.appendChild(wrapper);
  });
}

function setupMusic(invite) {
  const button = document.getElementById('musicToggle');

  if (!invite.musicEnabled || !invite.musicFile) {
    button.disabled = true;
    button.textContent = '음악 사용 안 함';
    return;
  }

  audio = new Audio(invite.musicFile);
  audio.loop = true;

  button.addEventListener('click', async () => {
    if (audio.paused) {
      try {
        await audio.play();
        button.textContent = '음악 정지';
      } catch (error) {
        setNotice('브라우저 정책으로 재생에 실패했습니다. 다시 눌러 주세요.');
      }
    } else {
      audio.pause();
      button.textContent = '음악 재생';
    }
  });
}

function createGuestbookItem(entry) {
  const li = document.createElement('li');
  li.className = 'guestbook-item';
  li.innerHTML = `
    <strong>${entry.name}</strong> <small>${formatDate(entry.createdAt)}</small>
    <p>${entry.message}</p>
    <div>
      <input type="password" placeholder="비밀번호" maxlength="30" data-role="delete-password" />
      <button data-role="delete">삭제</button>
    </div>
  `;

  li.querySelector('[data-role="delete"]').addEventListener('click', async () => {
    const password = li.querySelector('[data-role="delete-password"]').value;
    const response = await fetch(`/api/guestbook/${slug}/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: entry.id, password })
    });
    const data = await response.json();
    setNotice(data.message);
    if (response.ok) loadGuestbook();
  });

  return li;
}

async function loadGuestbook() {
  const response = await fetch(`/api/guestbook/${slug}`);
  const { entries } = await response.json();
  const list = document.getElementById('guestbookList');
  list.innerHTML = '';

  entries.forEach((entry) => list.appendChild(createGuestbookItem(entry)));
}

function bindGuestbookForm() {
  const form = document.getElementById('guestbookForm');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    const payload = {
      name: formData.get('name'),
      password: formData.get('password'),
      message: formData.get('message')
    };

    const response = await fetch(`/api/guestbook/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    setNotice(data.message);
    if (response.ok) {
      form.reset();
      loadGuestbook();
    }
  });
}

loadInvite();
