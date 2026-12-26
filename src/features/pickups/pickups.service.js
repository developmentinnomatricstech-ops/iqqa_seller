export function sellerPickups() { return [] }

export function verifyPickup() {
  throw new Error('Pickup confirmation is available through the delivery workflow.')
}
