const MENU_ROWS = [
  ['Cà phê', ['Đen đá', 30], ['Nâu đá', 35], ['Bạc xỉu', 40], ['Cốt dừa đá xay coffee', 43]],
  ['Món bán chạy', ['Rễ tranh hạt sen', 38], ['Rễ tranh thảo mộc', 38]],
  ['Matcha', ['Matcha latte', 38], ['Matcha đậu đỏ', 38], ['Matcha sữa đào', 40], ['Hoa nhài matcha cheese', 43], ['Xiêm sen matcha', 43]],
  ['Latte', ['Épresso latte', 35], ['Chocolate latte', 38], ['Khoai môn latte', 38], ['Black sugar latte', 40]],
  ['Trà Nhà', ['Hồng trà topping', 38], ['Ổi hồng', 40], ['Vải tươi', 40], ['Thơm đác', 43], ['Hạ sen tuyết', 43], ['Thanh nhãn lá nếp', 43]],
  ['Lục trà nhài sữa', ['Nhài sữa sen tím', 43], ['Nhài sữa cookies', 43], ['Nhài sữa kem dừa', 43], ['Nhài sữa cốm non', 43], ['Nhài sữa thảo mộc', 43]],
  ['Mì và món thêm', ['Mì hộp Kool', 27], ['Mì ly Hảo Hảo chua cay', 27], ['Mì nước hoặc khô Hảo Hảo', 27], ['Topping thêm', 8]],
];

const pad = x => String(x).padStart(2, '0');
const arrowSvg = '<svg style="transform:rotate(90deg)" aria-hidden="true"><use href="#arrow"/></svg>';

export function initMenus(views, { stopsEl, sectionsEl, drinksEl, panel, onSelectView }) {
  const groupList = [...new Set(views.map(v => v.floor))];
  const buttons = [];
  const headings = [];
  const tabs = [];

  function browse(idx) {
    const el = headings[idx];
    tabs.forEach((b, i) => b.classList.toggle('chosen', idx === i));
    stopsEl.scrollTop = el.offsetTop - headings[0].offsetTop;
  }

  for (const name of groupList) {
    const heading = document.createElement('h2');
    const tab = document.createElement('button');
    heading.textContent = name;
    tab.textContent = name;
    stopsEl.appendChild(heading);
    sectionsEl.appendChild(tab);
    headings.push(heading);
    tabs.push(tab);
    tab.onclick = () => browse(groupList.indexOf(name));
    for (const v of views.filter(a => a.floor === name)) {
      const el = document.createElement('button');
      el.innerHTML = '<small>' + pad(v.i + 1) + '</small>' + v.t + arrowSvg;
      el.onclick = () => {
        panel.close();
        onSelectView(v.i);
      };
      stopsEl.appendChild(el);
      buttons[v.i] = el;
    }
  }

  drinksEl.innerHTML =
    MENU_ROWS.map(
      ([group, ...items]) =>
        '<h2>' +
        group +
        '</h2>' +
        items.map(([title, price]) => '<div class="item">' + title + '<span>' + price + '.000 đ</span></div>').join('')
    ).join('') + '<p>Giá tham khảo theo ảnh thực đơn của quán, có thể thay đổi.</p>';

  return { groupList, buttons, headings, tabs, browse };
}
