const base = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:4000/api'
).replace(/\/$/, '');

export async function api(
  path,
  {
    method = 'GET',
    body,
    token,
    signal
  } = {}
) {
  let response;

  try {
    response = await fetch(base + path, {
      method,

      headers: {
        ...(body !== undefined
          ? {
              'Content-Type':
                'application/json'
            }
          : {}),

        ...(token
          ? {
              Authorization:
                'Bearer ' + token
            }
          : {})
      },

      ...(body !== undefined
        ? {
            body: JSON.stringify(body)
          }
        : {}),

      signal
    });

  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }

    throw new Error(
      'Cannot reach the server. Please check that the API is running.'
    );
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response
    .json()
    .catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data.message ||
      'Request failed. Please try again.'
    );

    error.status = response.status;

    throw error;
  }

  return data;
}