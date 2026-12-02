// webR 0.6.1 converts JavaScript null to an atomic R NA inside RList.
// An absent list member is R NULL, which is the kernel's no-prior contract.
export function curveInput(request) {
  const input = { ...request };
  if (input.prior === null) delete input.prior;
  return input;
}
