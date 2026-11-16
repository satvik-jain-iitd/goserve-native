# GoServe Native — Four Independent React Native Applications

The standalone, private monorepo for the **GoServe Native Mobile Ecosystem**, containing four independent React Native applications built with TypeScript, connected to the existing GoServe backend via an isolated staging environment.

---

## 1. Monorepo Architecture

```
goserve-native/
│
├── apps/
│   ├── customer/            # GoServe Customer (food discovery, checkout, live 18m tracking)
│   ├── kitchen/             # GoServe Kitchen (KDS chef station queue, prep timer, 86-ing)
│   ├── rider/               # GoServe Rider (turn-by-turn EV dispatch, pickup, proof of delivery)
│   └── admin-ops/           # GoServe Admin & Operations (hub live radar, SLA breach monitor, stock)
│
├── packages/
│   ├── design-system/       # GoServe Ink v3 design tokens, typography scales, Day/Night palettes
│   ├── ui-components/       # Reusable React Native atoms & molecules (GSText, GSButton, PaperSlip, StatusStamp)
│   ├── api-client/          # Centralized typed API client connected to GoServe backend
│   ├── domain-models/       # Verified schemas (Order, MenuItem, RiderLocation, SLA metrics)
│   ├── authentication/      # Google OAuth and role-based session management
│   ├── validation/          # Pincode geofencing, address formatting, phone number validators
│   └── shared-utils/        # Haversine distance, currency/time formatters, pricing algorithms
│
├── services/
│   └── local-development-tools/ # Prototype Lab cockpit and cross-app simulated state
│
├── docs/                    # Architecture blueprints, integration specifications, and audits
├── scripts/                 # Build, test, and staging provisioning automation
├── .env.example             # Safe environment variable template with zero production secrets
└── README.md
```

---

## 2. Four Independent Applications

Each application is **independently buildable and installable** with its own application ID, entry point, navigation tree, and permissions:

| Application | Package Identifier | Target Audience | Primary Hardware Focus |
|---|---|---|---|
| **GoServe Customer** | `com.goserve.customer` | Consumers | Android Phones (440x956 / 393x852) |
| **GoServe Kitchen** | `com.goserve.kitchen` | Cloud Kitchen Chefs | Android Tablets (10.1" / 1280x800) |
| **GoServe Rider** | `com.goserve.rider` | EV Delivery Partners | Rugged Android Phones (Outdoor sunlight) |
| **GoServe Admin & Ops**| `com.goserve.admin` | Hub Managers & Ops Leads | Android Tablets & Desktop Web |

---

## 3. Strict Isolation Rules

1. **Original Repository Safety:** The original `satvik-jain-iitd/GoServe` repository is a **read-only reference**. No commits, pushes, formatting, or file modifications are ever executed against it.
2. **Independent Git History:** `goserve-native` has its own completely independent Git tree starting from commit `0` with its own origin remote.
3. **Staging Environment Integration:** All backend communications target the **GoServe Staging Backend**. Zero development transactions, real payments, or push notifications ever touch the production environment.
4. **Zero Production Secrets:** Secrets live in `.env` (git-ignored). No keys or service-role credentials are committed to version control.

