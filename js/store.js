const Store = {
  KEY: 'bills',

  getAll() {
    const data = localStorage.getItem(this.KEY);
    return data ? JSON.parse(data) : [];
  },

  save(bill) {
    const bills = this.getAll();
    bills.unshift(bill);
    localStorage.setItem(this.KEY, JSON.stringify(bills));
  },

  remove(id) {
    const bills = this.getAll().filter(b => b.id !== id);
    localStorage.setItem(this.KEY, JSON.stringify(bills));
  },

  get(id) {
    return this.getAll().find(b => b.id === id) || null;
  }
};
