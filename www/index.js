// www.alextes.me -> alextes.me, keeping the path and query.
export default {
  fetch(request) {
    const url = new URL(request.url);
    return Response.redirect(`https://alextes.me${url.pathname}${url.search}`, 301);
  },
};
