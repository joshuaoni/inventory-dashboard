# Transfer & Start Job – API vs App Analysis

## 1. Mismatches (before integration)

### Transfer orders list

| Aspect            | Current app                                                                                                                                                       | API docs                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Base URL**      | `https://campaigns.createyourmeta-iv.com/inventory/store-count`                                                                                                   | `https://inventory.createyourmeta-iv.com` (or `VITE_API_BASE_URL`)                                     |
| **Path**          | `GET /transfer-orders`                                                                                                                                            | `GET /api/transfers`                                                                                   |
| **Auth**          | None                                                                                                                                                              | `Authorization: Bearer <token>`                                                                        |
| **Response**      | `{ ok, transferOrders }` with fields: `transfer_order_id`, `transfer_order_number`, `quantity_transfer`, `from_location_name`, `to_location_name`, `status`, etc. | `{ success, transfers }` with `_id`, `project`, `fromStation`, `toStation`, `quantity`, `status`, etc. |
| **Status values** | e.g. `transferred`, `pending`, `cancelled`                                                                                                                        | `PENDING`, `IN_TRANSIT`, `PAUSED`, `RECEIVED`, `COMPLETED`, `REJECTED`                                 |

The list page and table are built for the old shape; they need to use the new base URL, path, auth, and response/status values.

### Create transfer (Transfer Order popup)

| Aspect          | Current app                                 | API docs                                                                                    |
| --------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **API call**    | None (mock submit, console.log)             | `POST /api/transfers`                                                                       |
| **Body**        | N/A                                         | `project` (ID), `fromStation` (optional), `toStation` (ID), `quantity`, `reason` (optional) |
| **Destination** | Multi-select “locations” (hardcoded labels) | Single `toStation` (station ID). One transfer = one destination.                            |
| **Source**      | Not captured                                | Optional `fromStation` (e.g. current workstation when “Start Job” is used from a station).  |
| **Description** | Form field “description”                    | API field `reason` (same intent).                                                           |

So: one transfer = one `toStation`; we use a single destination station. Description → `reason`. When opening from a workstation we can send `fromStation`.

### “Start Job”

- **API docs**: There is no “start job” or “start transfer” endpoint.
- **App flow**: “Start Job” opens project details (StartJobPopup) then opens the Transfer Order popup. So “Start Job” = “I want to create a transfer for this project.”
- **Conclusion**: No separate API for “start job”. Integration = ensure the transfer popup receives the selected project (and optional current station) and calls `POST /api/transfers` with that context.

---

## 2. Gray areas / assumptions

1. **One transfer, one destination**  
   API has a single `toStation`. The UI currently has multi-select “locations”. We treat one submit = one transfer with one `toStation`. Creating multiple transfers (one per selected station) could be a later enhancement if needed.

2. **“Transferred” vs COMPLETED**  
   Old app uses `status === 'transferred'` for stats. We treat “completed” transfers as API status `COMPLETED` for counts and filters.

3. **fromStation when opening from workstation**  
   When the user opens the transfer popup from a workstation page (after “Start Job”), we can pass the current station ID as `fromStation`. When opening from elsewhere (e.g. global “Create transfer”), `fromStation` can be omitted.

4. **Stations for “Location” dropdown**  
   Destination options should come from `GET /api/stations` (same as workstations), not hardcoded labels. We’ll load stations and use their IDs for `toStation`.

5. **Transfer list route**  
   Transfer Orders page exists but the table component is fully commented out. We’ll wire the page to the new API and provide a working table for the new transfer shape.

---

## 3. Planned integration

1. **New `src/api/transfers.ts`**
   - `GET /api/transfers` (optional query: `status`, `fromStation`, `toStation`).
   - `POST /api/transfers` with body `project`, `toStation`, `quantity`, optional `fromStation`, optional `reason`.  
     Use `VITE_API_BASE_URL` and auth token (same as other app APIs).

2. **Types**
   - Add types for the doc’s transfer shape (e.g. `Transfer`, `CreateTransferRequest`, `TransfersResponse`).
   - Keep or isolate old inventory types for other endpoints; transfer list/detail use new types.

3. **Transfer Orders list page**
   - Use new `GET /api/transfers` and new types.
   - Replace or uncomment and adapt `TransferOrdersTable` to new fields (e.g. project name/code, from/to station, quantity, status).
   - Stats: e.g. total orders, total quantity, “completed” count using `COMPLETED`.

4. **Transfer Order popup (create)**
   - Get project (and optional `fromStation`) from store when opened from “Start Job”.
   - Load stations from `GET /api/stations` for a single “To station” dropdown.
   - Form: project (read-only from context), quantity, single toStation, reason (description).
   - Submit: `POST /api/transfers` then close and show success; optionally refetch transfer list.

5. **Start Job**
   - No new endpoint. Keep flow: Start Job → project details → open Transfer popup with that project (and current station when on workstation page). Only new part is that the popup now calls the real create-transfer API.

---

## 4. API status reference (transfer orders)

From docs:

- **PENDING** – Created, awaiting action
- **IN_TRANSIT** – In progress
- **PAUSED** – Paused by admin
- **RECEIVED** – Receiver accepted
- **COMPLETED** – Sender marked completed
- **REJECTED** – Receiver rejected

Flow: `PENDING → IN_TRANSIT → RECEIVED → COMPLETED`; `PAUSED` and `REJECTED` are side branches.
