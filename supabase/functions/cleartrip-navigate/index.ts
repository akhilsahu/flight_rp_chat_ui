const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface NavigateRequest {
  search_id: string;
  data_id: string;
  travel_option_id: string;
  fare_id: string;
  price: number;
  origin: string;
  destination: string;
  depart_date: string;
  cabin_type: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const body: NavigateRequest = await req.json();

    const params = new URLSearchParams({
      search_id: body.search_id,
      data_id: body.data_id,
      travel_option_id: body.travel_option_id,
      fare_id: body.fare_id,
      price: String(body.price),
      origin: body.origin,
      destination: body.destination,
      depart_date: body.depart_date,
      cabin_type: body.cabin_type,
    });

    const apiUrl = `https://www.cleartrip.com/api/flight/navigate/cleartrip?${params.toString()}`;

    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });

    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";

    return new Response(
      JSON.stringify({
        error: errorMessage,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
        status: 500,
      }
    );
  }
});
