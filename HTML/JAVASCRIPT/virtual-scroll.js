(function () {
  class VirtualScroll {
    constructor(container, options = {}) {
      this.container = container;
      this.itemHeight = options.itemHeight || 50;
      this.buffer = options.buffer || 5;
      this.items = [];
      this.renderItem = options.renderItem || ((item) => `<div>${item}</div>`);
      this.onScroll = options.onScroll || null;
      this.visibleStart = 0;
      this.visibleEnd = 0;
      this.totalHeight = 0;

      this.init();
    }

    init() {
      this.container.style.position = 'relative';
      this.container.style.overflow = 'auto';
      this.container.style.height = this.container.style.height || '400px';

      this.spacer = document.createElement('div');
      this.spacer.style.position = 'relative';
      this.spacer.style.width = '100%';
      this.container.appendChild(this.spacer);

      this.container.addEventListener('scroll', () => this.onContainerScroll());
      window.addEventListener('resize', () => this.update());
    }

    setItems(items) {
      this.items = items;
      this.totalHeight = items.length * this.itemHeight;
      this.spacer.style.height = `${this.totalHeight}px`;
      this.update();
    }

    onContainerScroll() {
      this.update();
      if (this.onScroll) {
        this.onScroll(this.container.scrollTop);
      }
    }

    update() {
      const scrollTop = this.container.scrollTop;
      const containerHeight = this.container.clientHeight;

      const startIndex = Math.max(0, Math.floor(scrollTop / this.itemHeight) - this.buffer);
      const endIndex = Math.min(
        this.items.length - 1,
        Math.ceil((scrollTop + containerHeight) / this.itemHeight) + this.buffer
      );

      if (startIndex === this.visibleStart && endIndex === this.visibleEnd) {
        return;
      }

      this.visibleStart = startIndex;
      this.visibleEnd = endIndex;
      this.render();
    }

    render() {
      // Remove itens antigos
      const oldItems = this.spacer.querySelectorAll('.virtual-item');
      oldItems.forEach(item => item.remove());

      // Renderizar itens visíveis
      const fragment = document.createDocumentFragment();

      for (let i = this.visibleStart; i <= this.visibleEnd; i++) {
        if (i >= this.items.length) break;

        const itemDiv = document.createElement('div');
        itemDiv.className = 'virtual-item';
        itemDiv.style.position = 'absolute';
        itemDiv.style.top = `${i * this.itemHeight}px`;
        itemDiv.style.height = `${this.itemHeight}px`;
        itemDiv.style.width = '100%';
        itemDiv.style.overflow = 'hidden';
        itemDiv.innerHTML = this.renderItem(this.items[i], i);

        fragment.appendChild(itemDiv);
      }

      this.spacer.appendChild(fragment);
    }

    destroy() {
      this.container.removeEventListener('scroll', this.onContainerScroll);
      window.removeEventListener('resize', this.update);
      this.spacer.remove();
    }
  }

  window.VirtualScroll = VirtualScroll;
})();
