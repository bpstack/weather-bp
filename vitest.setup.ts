import "@testing-library/jest-dom";

// jsdom has <dialog> but not its methods. This only opens and closes it; focus
// trapping and Escape are the browser's, and are not tested here.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
