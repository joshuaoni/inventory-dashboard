# Workstation Page Gap Analysis

## Executive Summary

This document identifies the gaps between the expected workstation functionality (showing projects with Incoming/In-Progress/Completed tabs based on transfer states) and the current implementation.

---

## Critical Issues Identified

### 1. **Project-Station Association Mismatch** ⚠️ CRITICAL

**Problem:**

- The frontend determines which projects belong to a workstation by checking if the project's `workstations` array contains the station ID
- This array comes from the project's initial `stations` field (set at project creation)
- **When a transfer is created, the project's `stations` array is NOT updated**
- Therefore, projects transferred to a new workstation won't appear there

**Current Implementation:**

```typescript
// WorkstationPage.tsx line 82-89
const allWorkstationProjects = useMemo(
  () =>
    workstation
      ? projects.filter((project) =>
          project.workstations.some((ws) => ws.id === workstation.id)
        )
      : [],
  [projects, workstation]
);
```

**Root Cause:**

- Projects are fetched via `fetchAllProjects()` which returns all projects with their initial `stations` array
- Transfers are tracked separately in the backend but don't update the project's `stations` field
- The backend likely tracks project-station relationships through transfers, but the frontend isn't using that data

**Expected Behavior:**

- Projects should appear in a workstation if:
  1. The project was initially assigned to that station (in `stations` array), OR
  2. There are transfers TO that station (regardless of status)

---

### 2. **Missing API Endpoint Usage** ⚠️ CRITICAL

**Problem:**

- There's a `fetchProjectsByStation(stationId)` API function that exists but is **never used**
- The `WorkstationPage` component uses `fetchAllProjects()` and filters client-side
- This approach cannot account for transfers

**Current Implementation:**

```typescript
// WorkstationPage.tsx line 58-62
useEffect(() => {
  if (workstationId && token && projects.length === 0) {
    fetchProjects(token); // Uses fetchAllProjects internally
  }
}, [workstationId, token, projects.length, fetchProjects]);
```

**Available but Unused:**

```typescript
// api/projects.ts line 114-144
export async function fetchProjectsByStation(
  stationId: string,
  token?: string
): Promise<ProjectsByStationApiResponse>;
```

**Expected Behavior:**

- Should use `fetchProjectsByStation(workstationId)` to get projects that belong to that station
- This endpoint likely returns projects based on both initial assignment AND transfers

---

### 3. **No Project Refresh After Transfer** ⚠️ HIGH

**Problem:**

- When a transfer is created, only the `transfers` query is invalidated
- The projects list is **not refreshed**
- This means transferred projects won't appear in the destination workstation until manual page refresh

**Current Implementation:**

```typescript
// TransferOrderPopup/index.tsx line 74
queryClient.invalidateQueries({ queryKey: ['transfers'] });
// Missing: queryClient.invalidateQueries({ queryKey: ['projects'] });
// Missing: fetchProjects() call
```

**Expected Behavior:**

- After creating a transfer, should:
  1. Invalidate projects query
  2. Refresh projects list (or refetch projects for both source and destination stations)

---

### 4. **Missing Incoming/In-Progress/Completed Logic** ⚠️ HIGH

**Problem:**

- Current tabs filter by **project status** (Active, In Progress, Completed, On Hold)
- User wants tabs based on **transfer states** for that specific workstation:
  - **Incoming**: Projects with transfers TO this station that are PENDING or IN_TRANSIT
  - **In Progress**: Projects with batches currently being worked on (transfers that are RECEIVED but not COMPLETED)
  - **Completed**: Projects where all batches for this station are COMPLETED

**Current Implementation:**

```typescript
// WorkstationPage.tsx line 17
const tabs = ['All', 'Active', 'In Progress', 'Completed', 'On Hold'];

// WorkstationPage.tsx line 93-99
const workstationProjects = useMemo(() => {
  if (activeTab === 'All') {
    return allWorkstationProjects;
  }
  // Filter by the exact status matching the tab name
  return allWorkstationProjects.filter((p) => p.status === activeTab);
}, [allWorkstationProjects, activeTab]);
```

**Expected Behavior:**

- Tabs should be: `['All', 'Incoming', 'In Progress', 'Completed']`
- Filtering logic should:
  1. Fetch transfers for the current workstation
  2. Group projects by transfer states
  3. Show projects in appropriate tabs based on transfer statuses

**Missing Data:**

- Frontend doesn't fetch transfers when loading workstation page
- No logic to determine project state based on transfers
- Need to understand: What makes a project "In Progress" at a station?
  - Is it when there's a RECEIVED transfer?
  - Is it when work is actively being done (needs backend tracking)?

---

### 5. **Tab Names Mismatch** ⚠️ MEDIUM

**Current Tabs:**

- `['All', 'Active', 'In Progress', 'Completed', 'On Hold']`

**Expected Tabs:**

- `['All', 'Incoming', 'In Progress', 'Completed']`

**Note:** "On Hold" might still be needed if projects can be paused at a workstation level.

---

### 6. **Batch Quantity Tracking** ⚠️ MEDIUM

**Problem:**

- User mentioned transferring "40 batches" but the project didn't show up
- The `Workstation` interface has a `quantity` field that's always set to 0:
  ```typescript
  // projectStore.ts line 49
  quantity: 0, // Default, can be calculated or fetched separately
  ```
- No logic to calculate quantity per workstation based on transfers

**Expected Behavior:**

- Should track quantity of items/batches at each workstation
- Quantity should be calculated from:
  - Initial assignment quantity (if any)
  - Transfers TO this station (received quantity)
  - Transfers FROM this station (subtract sent quantity)

---

### 7. **Backend Data Model Understanding** ⚠️ UNKNOWN

**Questions to Answer:**

1. Does the backend update project `stations` array when transfers are created?
2. Does `GET /api/projects/station/:stationId` return projects based on transfers?
3. How does the backend determine if a project is "incoming", "in progress", or "completed" at a station?
4. Does the backend track batch-level quantities per station?
5. What makes a batch "completed" at a station? Is there a separate completion endpoint?

**Recommendation:**

- Need to review backend API documentation or code to understand:
  - Project-station relationship model
  - Transfer status workflow
  - How quantities are tracked per station

---

## Summary of Required Changes

### Frontend Changes Needed:

1. **Use `fetchProjectsByStation` API**
   - Replace `fetchAllProjects()` with `fetchProjectsByStation(workstationId)` in `WorkstationPage`
   - This should return projects that belong to the station (including via transfers)

2. **Fetch Transfers for Workstation**
   - Add API call to fetch transfers for the current workstation
   - Filter by `toStation` to get incoming transfers
   - Use transfer data to determine project states

3. **Implement Transfer-Based Tab Logic**
   - Change tabs to: `['All', 'Incoming', 'In Progress', 'Completed']`
   - Implement filtering logic:
     - **Incoming**: Projects with transfers where `toStation === workstationId` and `status IN ['PENDING', 'IN_TRANSIT']`
     - **In Progress**: Projects with transfers where `toStation === workstationId` and `status === 'RECEIVED'` (and not all batches completed)
     - **Completed**: Projects where all transfers to this station have `status === 'COMPLETED'`

4. **Refresh Projects After Transfer**
   - In `TransferOrderPopup`, after successful transfer creation:
     - Invalidate projects query
     - Refetch projects for both source and destination stations

5. **Calculate Quantities Per Station**
   - Implement logic to calculate quantity per workstation based on transfers
   - Display quantity in project list

### Backend Verification Needed:

1. **Verify `GET /api/projects/station/:stationId` behavior**
   - Does it return projects based on transfers?
   - What's the response structure?

2. **Understand Transfer Status Workflow**
   - When does a transfer move from PENDING → IN_TRANSIT → RECEIVED → COMPLETED?
   - Is there a manual action required to mark as RECEIVED/COMPLETED?

3. **Batch Completion Logic**
   - How is batch completion tracked?
   - Is it automatic or manual?
   - Does it update transfer status or project status?

---

## Files That Need Changes

### Frontend:

1. `src/pages/WorkstationPage.tsx` - Major refactor needed
2. `src/components/TransferOrderPopup/index.tsx` - Add project refresh
3. `src/api/projects.ts` - Verify `fetchProjectsByStation` usage
4. `src/api/transfers.ts` - May need to add `fetchTransfersByStation` function
5. `src/store/projectStore.ts` - May need to add station-specific project fetching

### Backend (if changes needed):

- Need to verify backend endpoints support the required functionality
- May need new endpoints or modifications to existing ones

---

## Next Steps

1. **Verify Backend API Behavior**
   - Test `GET /api/projects/station/:stationId` with a station that has received transfers
   - Check if it returns projects transferred to that station
   - Understand transfer status workflow

2. **Implement Frontend Changes**
   - Start with using `fetchProjectsByStation` instead of filtering all projects
   - Add transfer fetching and tab logic
   - Test with real data

3. **Test Transfer Flow**
   - Create a transfer from Station A to Station B
   - Verify project appears in Station B
   - Verify project appears in correct tab (Incoming)
   - Test status transitions
