// The parts of a job we send back, with the customer's details filled in
export function showJob(job) {
  const customer = job.customerId;
  return {
    id: job.id,
    title: job.title,
    address: job.address,
    status: job.status,
    price: job.price ?? null,
    imageUrl: job.imageUrl ?? null,
    customer: customer && { id: customer.id, name: customer.name, phone: customer.phone },
  };
}
