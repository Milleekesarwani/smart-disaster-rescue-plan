import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  activeView: 'command-center',
  kpi: {
    activeUnits: 142,
    criticalAlerts: 18,
    peopleRescued: 1204
  },
  alerts: [
    { id: 1, type: 'SOS', location: 'Sector 4, Main Street', time: 'Just now', severity: 'high', lat: 37.779, lng: -122.410 },
    { id: 2, type: 'Water Level', location: 'River Basin North', time: '2 mins ago', severity: 'medium', lat: 37.760, lng: -122.430 }
  ],
  droneStatus: {
    active: 12,
    battery: '85%'
  }
};

const disasterSlice = createSlice({
  name: 'disaster',
  initialState,
  reducers: {
    setActiveView: (state, action) => {
      state.activeView = action.payload;
    },
    updateKpi: (state, action) => {
      state.kpi = { ...state.kpi, ...action.payload };
    },
    addAlert: (state, action) => {
      state.alerts.unshift(action.payload);
    }
  }
});

export const { setActiveView, updateKpi, addAlert } = disasterSlice.actions;
export default disasterSlice.reducer;
