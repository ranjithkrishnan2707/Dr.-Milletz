export async function POST() {
  return Response.json(
    { error: "Cash on Delivery is not available. Please use online payment." },
    { status: 410 }
  );
}
