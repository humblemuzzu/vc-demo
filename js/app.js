const App = {
  lastResult: null,

  init() {
    Bills.init();
    this.bindTabs();
    this.bindNewBill();
    this.bindSummary();
    this.bindHistory();
    this.bindModal();
    document.getElementById('bill-date').valueAsDate = new Date();
    this.renderItems();
  },

  // --- Tabs ---
  bindTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.add('active');

        if (tab.dataset.tab === 'history') {
          History.renderList();
        }
      });
    });
  },

  switchTab(name) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelector(`.tab[data-tab="${name}"]`).classList.add('active');
    document.getElementById(name).classList.add('active');
  },

  // --- New Bill ---
  bindNewBill() {
    const addPersonBtn = document.getElementById('add-person-btn');
    const personInput = document.getElementById('person-input');
    const addItemBtn = document.getElementById('add-item-btn');
    const calcBtn = document.getElementById('calculate-btn');

    addPersonBtn.addEventListener('click', () => this.addPerson());
    personInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') this.addPerson();
    });

    addItemBtn.addEventListener('click', () => {
      Bills.addItem();
      this.renderItems();
    });

    calcBtn.addEventListener('click', () => this.calculate());

    document.querySelectorAll('.toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        Bills.setSplitType(btn.dataset.split);
        this.renderItems();
      });
    });
  },

  addPerson() {
    const input = document.getElementById('person-input');
    if (Bills.addPerson(input.value)) {
      input.value = '';
      this.renderPeople();
      this.renderItems();
    }
  },

  renderPeople() {
    const container = document.getElementById('people-tags');
    container.innerHTML = Bills.current.people.map(p => `
      <span class="tag">${History.esc(p)}<button data-person="${History.esc(p)}">&times;</button></span>
    `).join('');

    container.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        Bills.removePerson(btn.dataset.person);
        this.renderPeople();
        this.renderItems();
      });
    });
  },

  renderItems() {
    const container = document.getElementById('items-list');
    const people = Bills.current.people;

    container.innerHTML = Bills.current.items.map(item => `
      <div class="item-row" data-id="${item.id}">
        <input type="text" value="${History.esc(item.name)}" placeholder="Item name" data-field="name">
        <input type="number" value="${item.price || ''}" placeholder="0.00" min="0" step="0.01" data-field="price">
        <div class="item-assign">
          ${Bills.current.splitType === 'item' && people.length > 0
            ? people.map(p => `
              <button class="assign-chip ${item.assignedTo.includes(p) ? 'selected' : ''}" data-person="${History.esc(p)}">${History.esc(p)}</button>
            `).join('')
            : ''
          }
        </div>
        <button class="delete-item-btn" data-id="${item.id}">&times;</button>
      </div>
    `).join('');

    container.querySelectorAll('.item-row').forEach(row => {
      const id = row.dataset.id;
      const item = Bills.current.items.find(i => i.id === id);

      row.querySelector('[data-field="name"]').addEventListener('input', e => {
        item.name = e.target.value;
      });

      row.querySelector('[data-field="price"]').addEventListener('input', e => {
        item.price = parseFloat(e.target.value) || 0;
      });

      row.querySelectorAll('.assign-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          Bills.toggleAssign(id, chip.dataset.person);
          this.renderItems();
        });
      });

      row.querySelector('.delete-item-btn').addEventListener('click', () => {
        Bills.removeItem(id);
        this.renderItems();
      });
    });
  },

  // --- Calculate ---
  calculate() {
    Bills.current.name = document.getElementById('bill-name').value;
    Bills.current.date = document.getElementById('bill-date').value;
    Bills.current.tax = parseFloat(document.getElementById('bill-tax').value) || 0;
    Bills.current.tip = parseFloat(document.getElementById('bill-tip').value) || 0;

    if (Bills.current.people.length === 0) {
      alert('Add at least one person.');
      return;
    }

    if (Bills.current.items.length === 0) {
      alert('Add at least one item.');
      return;
    }

    const result = Bills.calculate();
    if (!result) return;

    this.lastResult = result;
    this.renderSummary();
    this.switchTab('summary');
  },

  // --- Summary ---
  bindSummary() {
    document.getElementById('save-bill-btn').addEventListener('click', () => {
      if (!this.lastResult) return;
      Store.save(JSON.parse(JSON.stringify(Bills.current)));
      Bills.init();
      this.resetForm();
      this.switchTab('history');
    });
  },

  renderSummary() {
    const bill = Bills.current;
    const result = this.lastResult;

    document.getElementById('summary-empty').classList.add('hidden');
    document.getElementById('summary-content').classList.remove('hidden');
    document.getElementById('summary-title').textContent = bill.name || 'Untitled Bill';
    document.getElementById('summary-date').textContent = bill.date || '';

    const peopleDiv = document.getElementById('summary-people');
    peopleDiv.innerHTML = Object.entries(result.balances).map(([person, amount]) => {
      const items = bill.splitType === 'item'
        ? bill.items.filter(i => i.assignedTo.includes(person))
        : bill.items;

      return `
        <div class="person-summary">
          <h3><span>${History.esc(person)}</span><span class="total">$${amount.toFixed(2)}</span></h3>
          <ul class="person-items">
            ${items.map(i => `<li><span>${History.esc(i.name || 'Unnamed')}</span><span>$${(i.price / (bill.splitType === 'even' ? bill.people.length : (i.assignedTo.length || 1))).toFixed(2)}</span></li>`).join('')}
          </ul>
        </div>
      `;
    }).join('');

    const settleDiv = document.getElementById('settlement-list');
    if (result.settlement.length === 0) {
      settleDiv.innerHTML = '<p class="muted">Everyone is settled up!</p>';
    } else {
      settleDiv.innerHTML = result.settlement.map(t => `
        <div class="settlement-item">
          <span>${History.esc(t.from)}</span>
          <span class="settlement-arrow">&rarr;</span>
          <span>${History.esc(t.to)}</span>
          <span>$${t.amount.toFixed(2)}</span>
        </div>
      `).join('');
    }
  },

  resetForm() {
    document.getElementById('bill-name').value = '';
    document.getElementById('bill-date').valueAsDate = new Date();
    document.getElementById('bill-tax').value = '';
    document.getElementById('bill-tip').value = '';
    document.getElementById('people-tags').innerHTML = '';
    document.getElementById('items-list').innerHTML = '';
    document.getElementById('summary-empty').classList.remove('hidden');
    document.getElementById('summary-content').classList.add('hidden');
    this.lastResult = null;
  },

  // --- History ---
  bindHistory() {
    document.getElementById('history-list').addEventListener('click', e => {
      const deleteBtn = e.target.closest('.history-delete');
      if (deleteBtn) {
        e.stopPropagation();
        Store.remove(deleteBtn.dataset.id);
        History.renderList();
        return;
      }

      const card = e.target.closest('.history-card');
      if (card) {
        History.renderDetail(card.dataset.id);
      }
    });
  },

  // --- Modal ---
  bindModal() {
    document.getElementById('close-modal').addEventListener('click', () => {
      document.getElementById('detail-modal').classList.add('hidden');
    });

    document.getElementById('detail-modal').addEventListener('click', e => {
      if (e.target === e.currentTarget) {
        e.currentTarget.classList.add('hidden');
      }
    });
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
