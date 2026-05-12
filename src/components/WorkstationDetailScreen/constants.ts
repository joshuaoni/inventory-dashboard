export const STANDARD_TABS = ['All', 'Incoming', 'In Progress', 'Completed'] as const;

export const TAB_DISPLAY_NAMES: Record<string, string> = {
  Incoming: 'Incoming Projects',
  'In Progress': 'In Progress Projects',
  Completed: 'Completed Projects',
};

export const DESIGN_TAB_DISPLAY_NAMES: Record<string, string> = {
  Incoming: 'Incoming Designs',
  'In Progress': 'In Progress Designs',
};

export const FULFILLMENT_TABS = ['Pending Delivery', 'Delivered'] as const;

export const OMOLE_FINISHED_STORE_TABS = ['In Progress'] as const;
