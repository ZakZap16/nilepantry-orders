# NilePantry Orders --- Sprint 1

NilePantry Orders is a static order-tracking website for NilePantry, an online grocery delivery business serving Cairo and Giza from four dark stores: Nasr City (NSR), Maadi (MAA), Dokki (DOK), and 6th of October City (OCT).

## Live website

[View the deployed order status page](https://zakzap16.github.io/nilepantry-orders/)

## Project objectives

- Illustrate the proposed network architecture and communication protocols.
- Explore DNS, TCP, TLS, HTTP and HTTPS using curl and Wireshark.
- Explore REST API methods and response codes using Postman.
- Build an accessible, responsive order status page using HTML and CSS.

## Repository structure

```text
nilepantry-orders/
├── README.md
├── .github/workflows/
│   └── deploy-pages.yml
├── FS-S1_starter_files/
│   ├── architecture_notes.md
│   ├── brand_notes.md
│   ├── order_NP-MAA-29874.json
│   └── order_status_wireframe.txt
├── web/
│   └── order-status/
│       ├── index.html
│       └── styles.css
├── postman/
│   └── nilepantry-api-exploration.postman_collection.json
├── network/
│   ├── landscape-diagram.png
│   ├── curl/
│   └── wireshark/
└── docs/
    └── landscape_report.pdf
```

## Running locally

Clone the repository:

```bash
git clone https://github.com/ZakZap16/nilepantry-orders.git
cd nilepantry-orders
```

Open `web/order-status/index.html` in a web browser.

No dependencies, installation or build step are required.

## Order status page

The page displays order `NP-MAA-29874` using the supplied order data, including:

- Order status and estimated arrival.
- Delivery progress and timestamps.
- Ordered products and payment summary.
- Store, customer and rider information.
- Customer support form.

The page uses semantic HTML, accessible form labels, keyboard focus indicators, a skip link and mobile-first responsive CSS.

Responsive layouts were checked at 360px, 768px and 1280px.

The page is a static prototype. The support form is not connected to a backend.

## Network architecture and testing

The proposed architecture diagram is located in `network/landscape-diagram.png`. It labels the protocol and port on each flow, maps the flows to the TCP/IP layers (Application, Transport, Internet and Link), and marks where TLS starts (client device) and ends (CDN edge and API load balancer).

The `network/curl/` directory contains evidence of DNS lookup, request timing, GET, HEAD, POST, not-found responses and plain HTTP requests.

The `network/wireshark/` directory contains:

- `https-to-api.pcapng`
- `plain-http.pcapng`

The captures demonstrate DNS resolution, TCP connection establishment, TLS negotiation and the difference between encrypted HTTPS and unencrypted HTTP traffic. The plain HTTP capture contains the readable `GET / HTTP/1.1` request to port 80 only; the readable HTTP response is shown in the curl plain-HTTP output.

The NilePantry `.example` hostnames represent proposed infrastructure rather than publicly deployed services.

## Postman API exploration

Import `postman/nilepantry-api-exploration.postman_collection.json` into Postman.

DummyJSON was used as a substitute because JSONPlaceholder was not reachable during testing.

Set the collection variable `baseUrl` to:

```text
https://dummyjson.com
```

The collection explores GET, POST, PUT, PATCH and DELETE requests, including a not-found response. Requests include response assertions.

DummyJSON simulates write operations; changes are not permanently stored. These requests demonstrate REST concepts rather than a deployed NilePantry backend.

## Validation and accessibility

Check Result

---

W3C Nu HTML Checker Zero errors
Lighthouse Performance 100/100
Lighthouse Accessibility 100/100
Lighthouse Best Practices 96/100
Lighthouse SEO 100/100

Lighthouse was run against the deployed website using mobile testing. The accessibility score exceeds the required minimum of 90.

## Deployment

The static website is published through GitHub Pages using a GitHub Actions workflow.

## Project report

The accompanying eight-page Sprint 1 report documents the network landscape, curl and Wireshark evidence, REST API exploration, architecture questions, responsive layouts and validation results.

## AI-use disclosure

AI assistance was used for project guidance, drafting and refining documentation, reviewing HTML and CSS code, and assisting with the GitHub Pages deployment workflow. The project also includes manually collected testing evidence, browser screenshots and validation results.
