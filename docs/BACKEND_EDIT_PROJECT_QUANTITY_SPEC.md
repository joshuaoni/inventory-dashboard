# Backend spec: Edit project quantity (per-station)

## Summary

The frontend has an **Edit quantity** flow on the project detail page. It allows admins to set a **new quantity** per station. The backend currently **does not support** persisting or returning the data this flow needs. This document describes the frontend contract and the backend changes required.

---

## 1. Frontend behaviour (current)

### 1.1 Where it appears

- **Project detail page** → Edit project dropdown → **Edit quantity**.
- A modal opens: **Edit Project Quantity** with one collapsible section per **station** in the project.

### 1.2 Data shown per station

For each project station the UI shows:

| Field                 | Type               | Meaning                                                                                |
| --------------------- | ------------------ | -------------------------------------------------------------------------------------- |
| **Station name**      | string             | Display name of the station (from `station.name`).                                     |
| **Incoming quantity** | number (read-only) | Current quantity at that station. Used as reference before editing.                    |
| **New quantity**      | number (input)     | Value the user enters. This is what should be “saved” as the quantity at that station. |

- Sections are built from the project’s **stations** (same list as in project detail).
- **Incoming quantity** is taken from `station.quantity` or `station.incomingQuantity` if the API provides it; otherwise the frontend falls back to `station.quantity` or `0`.

### 1.3 Payload when user clicks “Update Quantities”

The frontend calls the handler with an array of:

```ts
interface EditProjectQuantityValues {
  sectionId: string; // station _id (ObjectId string)
  newQuantity: string; // user input, numeric string (e.g. "25")
}
```

Example:

```json
[
  { "sectionId": "507f1f77bcf86cd799439011", "newQuantity": "30" },
  { "sectionId": "507f1f77bcf86cd799439012", "newQuantity": "10" }
]
```

- One entry per station that was shown in the form (all project stations).
- `newQuantity` may be `""` if the user left the field empty; the backend can treat that as 0 or “no change” as appropriate.

### 1.4 What the frontend expects after a successful update

1. Success response (e.g. 200 + JSON body).
2. So that when the project is refetched (e.g. `GET /api/projects/:id`), the **quantity shown per station** reflects the updated values (and optionally **incoming** if the API supports it).

---

## 2. Current backend behaviour (relevant parts)

- **Project quantity**
  - `Project.quantity` is a **single number** (total project quantity).
  - Per-station quantity is **not stored** on the project; it is **derived** in the list endpoint from:
    - Initial quantity at the **first production station** only (`project.quantity`).
    - **TransferOrder** records: add incoming quantities, subtract outgoing.
  - So “quantity at station” is computed (e.g. in `getProjects` and similar), not read from a per-station field.

- **GET project by ID** (`getProjectById`)
  - Returns project with `stations` array.
  - Stations come from `project.stations` (station ref, index, dueDate, startDate, assignedTo, etc.).
  - **No per-station `quantity` (or `incomingQuantity`) is added** in the single-project response today. So the edit-quantity modal may have no (or wrong) “Incoming quantity” unless the frontend got data from elsewhere.

- **Update project** (`PUT /api/projects/:id`)
  - Supports e.g. `projectName`, `description`, `projectType`, `stations`, `deadline`, `quantity` (single number).
  - **No support for “quantity per station”**; `quantity` is the global project quantity only.

So today:

- The backend **cannot persist** “new quantity” per station.
- The backend **does not return** per-station quantity (or incoming) in the single-project response the edit-quantity modal relies on.

---

## 3. Required backend changes

### 3.1 Option A (recommended): Per-station quantity override

- **Schema**
  - Add an optional **quantity override** per station, e.g. on `Project.stations[]`:
    - `quantityOverride?: number`
  - When present, this value is used as the **quantity at that station** for display (and for any logic that uses “quantity at station”). When absent, keep current behaviour (derive from `project.quantity` + transfers).

- **GET project by ID**
  - For each station in the response, include:
    - **quantity**: computed quantity at that station (current logic), **or** `quantityOverride` if set.
    - Optionally **incomingQuantity** if you define it (e.g. quantity in PENDING transfers to that station); otherwise frontend can keep using `quantity` for the “Incoming quantity” field.
  - So the edit-quantity modal receives current (or incoming) quantity and can display it as read-only.

- **New endpoint: Update project station quantities**
  - **Method/URL**: e.g. `PATCH /api/projects/:projectId/station-quantities`
  - **Auth**: Same as update project (e.g. admin or allowed role).
  - **Body**:
    ```json
    {
      "updates": [
        { "stationId": "<ObjectId>", "quantity": 30 },
        { "stationId": "<ObjectId>", "quantity": 10 }
      ]
    }
    ```
  - **Behaviour**:
    - Validate `projectId` and that the project exists.
    - For each `stationId`, ensure it is one of the project’s stations (present in `project.stations`).
    - Set `quantityOverride` for that station entry to the given `quantity` (or clear override if you use a sentinel like `null` to mean “use computed”).
    - Persist and return success (e.g. 200 and updated project or `{ success: true }`).
  - **Validation**:
    - `updates`: array of `{ stationId: ObjectId, quantity: number }`.
    - `quantity` ≥ 0 (or reject invalid values).

- **List endpoints** (e.g. getProjects, getProjectsByStation)
  - When computing “quantity at station”, if the project has `quantityOverride` for that station, use it instead of the transfer-based value (so list views stay consistent with the edit-quantity flow).

### 3.2 Option B: No overrides, only adjust global quantity

- Simpler but **does not match** the current UX: the UI asks for “new quantity” **per station**. Mapping that to a single `project.quantity` is ambiguous (which station’s value to use?). So Option A is recommended.

### 3.3 Optional: “Incoming” quantity

- If you want the form to show a distinct “Incoming” value (e.g. quantity in PENDING transfers to that station), you can add **incomingQuantity** per station in the GET project response and the frontend will use it for the read-only “Incoming quantity” field. Otherwise, the frontend can keep using the same **quantity** for that field.

---

## 4. API contract summary for backend

| Item                                               | Requirement                                                                                                                                           |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **GET /api/projects/:id**                          | Include **quantity** (and optionally **incomingQuantity**) per station in the returned `stations` array so the edit-quantity form has current values. |
| **New PATCH /api/projects/:id/station-quantities** | Accept **updates**: `[{ stationId, quantity }, ...]`. Persist per-station quantity (e.g. via `quantityOverride`). Return success.                     |
| **List endpoints**                                 | When returning per-station quantity, use the stored override for that station when present.                                                           |

---

## 5. Frontend integration (after backend is ready)

- **Edit quantity submit**: Call `PATCH /api/projects/:projectId/station-quantities` with body `{ updates: values.map(v => ({ stationId: v.sectionId, quantity: Number(v.newQuantity) || 0 })) }`, then refetch project and close modal.
- **Incoming quantity**: If the backend adds **incomingQuantity** per station in GET project, the frontend will use it for the read-only field; otherwise it will keep using the single **quantity** field.

---

## 6. File references (backend)

- **Model**: `inventory-backend/src/models/project.model.ts` — `IProjectStation` and `ProjectStationSchema` (add `quantityOverride`).
- **Controller**: `inventory-backend/src/controllers/project.controller.ts` — `getProjectById` (add per-station quantity/incoming in response); new handler for PATCH station-quantities; list flows that compute per-station quantity (use override when present).
- **Routes**: `inventory-backend/src/routes/project.routes.ts` — register `PATCH /:id/station-quantities`.
- **Validation**: New validation schema for the PATCH body (`updates` array, `stationId`, `quantity`).
