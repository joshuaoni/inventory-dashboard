# Workstation Tabs Logic - Incoming, In Progress, Completed

## Transfer Status Flow

Based on the backend code, here's the transfer workflow:

1. **PENDING** - Transfer created, awaiting action (not yet sent)
2. **IN_TRANSIT** - Transfer is in progress (items being moved)
3. **RECEIVED** - Destination station received the items (receiver accepts, work can begin)
4. **COMPLETED** - Sender marks transfer as completed (work is done at destination, sender confirms)
5. **PAUSED** - Transfer paused by admin
6. **REJECTED** - Receiver rejected the transfer

**Key Point**: Only the **sender** (who created the transfer) can mark it as COMPLETED, and only after it's been RECEIVED.

## What "Completed" Means at a Workstation

**Completed** means: All work at this station for this project is done, and the sender has confirmed completion.

- When a transfer is marked COMPLETED, it means:
  - The items were received at the destination station
  - Work was done at the destination station
  - The sender (from the source station) confirms the work is complete

## Recommended Tab Logic (IMPLEMENTED)

### **Incoming Tab**
Projects that have items coming TO this station but not yet received:
- Has transfers TO this station with status: `PENDING`, `IN_TRANSIT`, or `PAUSED`
- Items are on the way but not yet at the station
- **Priority**: Highest - if ANY transfer is incoming, show in this tab

### **In Progress Tab**
Projects that have items at this station where work is currently happening:
- Has transfers TO this station with status: `RECEIVED` (items received, work in progress)
- OR: Project is initially assigned to this station (not via transfer) and items are still at the station
- Items are at the station, work is being done or can be done

### **Completed Tab** (Option 2: Quantity-Based)
Projects where all work at this station is done:
- **Quantity at station = 0** (all items have been transferred out)
- Automatic completion - no manual action needed
- Work is done when all items have been moved to the next station
- Simple and clear: No items = Work complete

## Edge Cases

1. **Projects initially assigned** (not via transfer):
   - Show in "In Progress" if they're at the station
   - Show in "Completed" if all items have been transferred out

2. **Multiple transfers for same project**:
   - If quantity = 0 → "Completed" (all items transferred out)
   - If ANY transfer is incoming → "Incoming"
   - Otherwise → "In Progress" (items at station, work happening)

3. **PAUSED transfers**:
   - Treat similar to PENDING/IN_TRANSIT (incoming)

4. **REJECTED transfers**:
   - Don't count towards quantity or status
   - Project might still be in other tabs based on other transfers

## Implementation Notes

- Need to check both incoming AND outgoing transfers
- Need to handle projects initially assigned vs transferred
- Quantity calculation already handled by backend
- Status calculation should be done in backend for consistency
