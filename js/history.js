const History = {
  renderList() {
    const bills = Store.getAll();
    const list = document.getElementById('history-list');
    const empty = document.getElementById('history-empty');

    if (bills.length === 0) {
      empty.classList.remove('hidden');
      list.innerHTML = '';
      return;
    }

    empty.classList.add('hidden');
    list.innerHTML = bills.map(bill => {
      const total = bill.items.reduce((s, i) => s + (i.price || 0), 0) + (bill.tax || 0) + (bill.tip || 0);
      return `
        <div class="history-card" data-id="${bill.id}">
          <div class="history-card-header">
            <h3>${this.esc(bill.name || 'Untitled')}</h3>
            <span class="total">$${total.toFixed(2)}</span>
          </div>
          <div class="history-card-meta">
            <span>${bill.date || 'No date'}</span>
            <span>${bill.people.length} people &middot; ${bill.items.length} items</span>
            <button class="history-delete" data-id="${bill.id}">Delete</button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderDetail(id) {
    const bill = Store.get(id);
    if (!bill) return;

    const body = document.getElementById('detail-body');
    const result = Bills.calculate.call({ current: bill });

    let html = `<h2>${this.esc(bill.name || 'Untitled')}</h2>`;
    html += `<p class="muted">${bill.date || 'No date'} &middot; ${bill.splitType === 'even' ? 'Split Evenly' : 'Split by Item'}</p>`;

    html += `<h3 style="margin:1rem 0 0.5rem">Items</h3>`;
    html += `<ul class="person-items">`;
    bill.items.forEach(item => {
      const assignees = item.assignedTo.join(', ') || 'Unassigned';
      html += `<li><span>${this.esc(item.name || 'Unnamed')} <span class="muted">(${assignees})</span></span><span>$${(item.price || 0).toFixed(2)}</span></li>`;
    });
    html += `</ul>`;

    if (bill.tax || bill.tip) {
      html += `<p style="margin-top:0.5rem;font-size:0.8125rem" class="muted">`;
      if (bill.tax) html += `Tax: $${bill.tax.toFixed(2)}`;
      if (bill.tax && bill.tip) html += ` &middot; `;
      if (bill.tip) html += `Tip: $${bill.tip.toFixed(2)}`;
      html += `</p>`;
    }

    if (result) {
      html += `<h3 style="margin:1rem 0 0.5rem">Who Owes What</h3>`;
      Object.entries(result.balances).forEach(([person, amount]) => {
        html += `<div class="settlement-item"><span>${this.esc(person)}</span><span class="total">$${amount.toFixed(2)}</span></div>`;
      });

      if (result.settlement.length > 0) {
        html += `<h3 style="margin:1rem 0 0.5rem">Settlement</h3>`;
        result.settlement.forEach(t => {
          html += `<div class="settlement-item"><span>${this.esc(t.from)}</span><span class="settlement-arrow">&rarr;</span><span>${this.esc(t.to)}</span><span>$${t.amount.toFixed(2)}</span></div>`;
        });
      }
    }

    body.innerHTML = html;
    document.getElementById('detail-modal').classList.remove('hidden');
  },

  esc(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};
