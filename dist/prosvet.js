(() => {
  const get = id => document.getElementById(id);
  // Do not interpret the old fictitious models as actual photographs.
  const key = 'forma.prosvet.photos.v1';
  const photos = [
  {
    "id": "KP7p0-DRGbg",
    "name": "Глубокий купол",
    "kind": "Один подвес",
    "alt": "Светлый купольный плафон с открытым нижним краем на серой стене",
    "desc": "Нижняя кромка скрывает часть лампы. Отметьте, на какой высоте будет висеть подвес и будет ли видна лампа с места за столом.",
    "author": "Phil Desforges",
    "url": "https://unsplash.com/photos/white-pendant-lamp-KP7p0-DRGbg"
  },
  {
    "id": "yld7ujjPRF8",
    "name": "Разные высоты",
    "kind": "Группа",
    "alt": "Группа разноцветных абажуров на разных уровнях",
    "desc": "Абажуры разных размеров висят на разной высоте. Укажите, на каком расстоянии от пола хотите видеть нижний край.",
    "author": "Anne Nygård",
    "url": "https://unsplash.com/photos/four-assorted-color-pendant-lamps-turned-on-yld7ujjPRF8"
  },
  {
    "id": "cKTOG6HGCcE",
    "name": "Открытая лампа",
    "kind": "Один подвес",
    "alt": "Светящаяся лампа на длинном шнуре рядом с зеркалом",
    "desc": "У открытой лампы видна вся колба. Обсудите, где окажется её отражение и как оно будет выглядеть на уровне глаз.",
    "author": "Jana Heinemann",
    "url": "https://unsplash.com/photos/white-pendant-lamp-turned-on-near-white-wooden-cabinet-cKTOG6HGCcE"
  },
  {
    "id": "yQbtlMPO07M",
    "name": "Светлая дуга",
    "kind": "Группа",
    "alt": "Светлые круглые плафоны расположены по дуге вдоль потолка",
    "desc": "Ряд повторяет изгиб потолка. В заметках укажите, по какой линии разместить свет в вашей комнате.",
    "author": "Tessa Rampersad",
    "url": "https://unsplash.com/photos/white-pendant-lamps-yQbtlMPO07M"
  },
  {
    "id": "Koj7a_Hj2d0",
    "name": "Над столом",
    "kind": "Один подвес",
    "alt": "Тёмный подвес над круглым деревянным столом в кафе",
    "desc": "Центр светового пятна приходится на стол. Для обсуждения пригодятся размеры столешницы и расположение обеденной зоны.",
    "author": "Daniela",
    "url": "https://unsplash.com/photos/black-pendant-lamp-turned-on-near-brown-wooden-table-Koj7a_Hj2d0"
  },
  {
    "id": "p1MrRrw5sd4",
    "name": "Открытый каркас",
    "kind": "Группа",
    "alt": "Горящие лампы в тёмных проволочных каркасах",
    "desc": "Через контур плафона видны лампы. Укажите, хотите ли вы повторить ритм одинаковых каркасов или смешать несколько форм.",
    "author": "Luiz Felipe",
    "url": "https://unsplash.com/photos/pendant-lamps-p1MrRrw5sd4"
  }
];
  const filters = [...document.querySelectorAll('.filters button')];
  const groups = ['', 'Один подвес', 'Группа'];
  const filterKey = 'forma.prosvet.filter';
  function filterCatalog(index) {
    filters.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    let visible = 0;
    document.querySelectorAll('.shelf article').forEach(card => {
      card.hidden = index !== 0 && card.dataset.kind !== groups[index];
      if (!card.hidden) visible++;
    });
    get('matches').textContent = 'Показано фотографий — ' + visible;
  }
  if (filters.length) {
    let index = 0;
    try { index = Number(sessionStorage.getItem(filterKey)); } catch {}
    if (filters[index]) filterCatalog(index);
    filters.forEach((button, i) => button.onclick = () => {
      filterCatalog(i);
      try { sessionStorage.setItem(filterKey, String(i)); } catch {}
    });
  }
  const byId = id => photos.find(photo => photo.id === id);
  let list = [];
  function restore() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(data)) list = data.filter(row => row && typeof row.room === 'string' &&
        Number.isInteger(row.qty) && row.qty > 0 && row.qty <= 99 &&
        byId(row.id) && typeof row.memo === "string");
    } catch { unavailable(); }
    get('count').textContent = list.reduce((total, row) => total + row.qty, 0);
  }
  function unavailable() {
    if (get('storage')) get('storage').textContent = 'Хранилище недоступно. Скачайте список до ухода со страницы.';
  }
  restore();
  const form = get('choice');
  if (!form) {
    window.addEventListener('pageshow', restore);
    return;
  }
  const model = get('model'), room = get('room'), qty = get('qty');
  photos.forEach(photo => model.add(new Option(photo.name,photo.id)));
  const requested = Number(new URLSearchParams(location.search).get('model'));
  model.selectedIndex = photos[requested] ? requested : 0;
  function scene() {
    const photo = byId(model.value);
    get('scene').src = photo.id + '.jpg';
    get('scene').alt = photo.alt;
    get('detail').textContent = photo.desc;
    get('credit').href = photo.url;
    get('credit').textContent = 'Фото · ' + photo.author + ' ↗';
  }
  form.hidden = false;
  form.oninput = () => { get('status').textContent = ''; };
  model.onchange = () => {
    scene();
    const url = new URL(location.href);
    url.searchParams.set('model', model.selectedIndex);
    // Some file:// browsers prohibit changing the query through history.
    try { history.replaceState(null, '', url); } catch {}
  };
  for (const field of [room, qty]) {
    const error = get(field.id + '-error');
    field.oninvalid = event => {
      event.preventDefault();
      error.hidden = false;
      field.setAttribute('aria-invalid', 'true');
      if (field === room || room.validity.valid) field.focus();
    };
    field.oninput = () => {
      if (field.validity.valid) {
        error.hidden = true;
        field.removeAttribute('aria-invalid');
      }
    };
  }
  function summary() {
    const total = list.reduce((sum,row) => sum + row.qty,0);
    get('count').textContent = total;
    get('total').textContent = total ? 'Всего светильников — ' + total : 'Добавьте первый светильник в разделе подбора.';
    get('print').hidden = get('download').hidden = !total;
    get('storage').hidden = !total;
    get('items').hidden = !total;
  }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(list)); } catch { unavailable(); }
    summary();
  }
  function render() {
    get('items').replaceChildren();
    list.forEach((row,index) => {
      const line = document.createElement('div');
      line.className = 'line';
      const title = document.createElement('strong'), desc = document.createElement('span');
      title.textContent = row.room;
      const photo = byId(row.id);
      const thumb = document.createElement('img');
      thumb.src = row.id + '.jpg';
      thumb.alt = photo.alt;
      thumb.width = 96;
      thumb.height = 118;
      const photoLink = document.createElement('a');
      photoLink.href = 'light-room.html?model=' + photos.indexOf(photo);
      photoLink.setAttribute('aria-label', 'Открыть фото «' + photo.name + '»');
      photoLink.append(thumb);
      const source = document.createElement('a');
      source.href = photo.url;
      source.textContent = 'Фото · ' + photo.author + ' ↗';
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      const name = document.createElement('span');
      name.textContent = photo.name;
      desc.append(name, source);
      if (row.memo) desc.append(row.memo);
      const label = row.room + ', ' + photo.name;
      const amount = document.createElement('input');
      Object.assign(amount,{type:'number',min:1,max:99,value:row.qty,required:true});
      amount.setAttribute('aria-label','Количество — ' + label);
      amount.name = 'quantity-' + index;
      amount.inputMode = 'numeric';
      const warning = document.createElement('small');
      warning.className = 'error';
      warning.setAttribute('role', 'alert');
      warning.id = 'error-' + index;
      warning.hidden = true;
      desc.append(warning);
      amount.setAttribute('aria-describedby',warning.id);
      amount.onchange = () => {
        if (!amount.validity.valid) {
          amount.value = row.qty;
          warning.hidden = false;
          warning.textContent = 'Нужно от 1 до 99 шт. Оставили прежнее количество.';
          return;
        }
        warning.hidden = true;
        row.qty = Number(amount.value);
        save();
      };
      const remove = document.createElement('button');
      remove.textContent = 'Удалить';
      remove.setAttribute('aria-label','Удалить — ' + label);
      remove.onclick = () => {
        if (!confirm('Удалить позицию «' + label + '»?')) return;
        list.splice(index,1);
        get('status').textContent = '';
        save();
        render();
        (get('items').querySelectorAll('button')[Math.min(index,list.length-1)] || get('model')).focus();
      };
      line.append(photoLink,title,desc,amount,remove);
      get('items').append(line);
    });
    summary();
  }
  form.onsubmit = event => {
    event.preventDefault();
    const row = {room:room.value.trim(),id:model.value,memo:get("memo").value.trim(),qty:Number(qty.value)};
    const existing = list.find(item => item.room.toLowerCase() === row.room.toLowerCase() && item.id === row.id && item.memo === row.memo);
    if (existing && existing.qty + row.qty > 99) {
      get('status').textContent = 'В одной позиции может быть до 99 светильников.';
      return;
    }
    if (existing) existing.qty += row.qty;
    else list.push(row);
    save();
    render();
    const link = document.createElement('a');
    link.href = '#list';
    link.textContent = 'К списку ↓';
    link.className = 'jump-list';
    link.style.textDecoration = 'underline';
    get('status').replaceChildren(row.room + ' · Добавлено ' + row.qty + ' шт. ', link);
  };
  get('download').onclick = () => {
    summary();
    const text = ['Просвет. Подборка освещения','Идеи для обсуждения с дизайнером','',
      ...list.map(row => {
        const photo = byId(row.id);
        return [row.room + ' — ' + photo.name + ' — ' + row.qty + ' шт.', row.memo,
          'Фото · ' + photo.author + ' / Unsplash', photo.url + '\n'].filter(Boolean).join('\n');
      }),'',get('total').textContent].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    a.download = 'Просвет — подборка.txt';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  };
  get('print').onclick = () => window.print();
  window.addEventListener('beforeprint', () => {
    document.querySelectorAll('.line input').forEach(el => el.blur());
  });
  window.addEventListener('pageshow', event => { if (event.persisted) { restore(); render(); scene(); } });
  scene();
  render();
  if (location.hash === '#list') get('list').scrollIntoView();
})();
