import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Member } from '../types/expense';
import { getSampleTripData } from '../utils/storage';

export interface MembersState {
  items: Member[];
}

const initialState: MembersState = {
  items: getSampleTripData().members,
};

const membersSlice = createSlice({
  name: 'members',
  initialState,
  reducers: {
    setMembers(state, action: PayloadAction<Member[]>) {
      state.items = action.payload;
    },
  },
});

export const { setMembers } = membersSlice.actions;
export default membersSlice.reducer;
