import '@testing-library/jest-dom';

// Jsdom does not implement <dialog>.showModal / close
HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
};

HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
};
