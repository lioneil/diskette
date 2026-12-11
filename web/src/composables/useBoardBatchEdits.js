import { useBatchEdits } from '@/composables/useBatchEdits.js';
import { useBatchWrite } from '@/composables/useBatchWrite.js';
import { useBoardBatch } from '@/composables/useBoardBatch.js';
import { useBoardFocus } from '@/composables/useBoardFocus.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

/**
 * Sets the priority or the assignee of the selected cards of the board, or archives or deletes them, through the
 * batches both pages share. Each card is written in board order, a card the server refuses stays selected, and after a
 * removal focus goes to the card below the last removed one in its lane, else the card above the first, else the fold
 * button of that lane.
 *
 * @returns {{
 *   setField: (field: 'priority' | 'assignee', value: string) => Promise<void>,
 *   archive: () => Promise<void>,
 *   remove: () => Promise<void>,
 * }} The function that sets a field on every selected card ('' clears the assignee), and the functions that archive
 *   and delete the selection after asking.
 */
export const useBoardBatchEdits = () => {
  const writes = useTicketWrites();
  const { selected, isSelected } = useBoardSelection();
  const { openColumns } = useBoardView();
  const { focusCard, focusToggle } = useBoardFocus();
  const frame = useBoardBatch();
  const { cardOf } = frame;
  const batchWrite = useBatchWrite();

  // A card the server holds newer than the board shows its new values, so the writer sees what changed.
  const onConflict = (code, fresh) => {
    if (fresh) writes.preview(code, writes.toCard(fresh));
  };

  return useBatchEdits({
    frame,
    selected,
    write: (code, fields, outcome) => batchWrite.write(code, fields, outcome, { cardOf, onConflict }),
    // A card a filter or a collapse hid while the batch ran has left the selection and is not written.
    skip: (code) => !isSelected(code),
    placeOf: (code) => {
      const column = cardOf(code)?.column;
      const lane = openColumns.value.find((c) => c.name === column);
      return { place: column, codes: (lane?.tickets ?? []).map((t) => t.code) };
    },
    focusCode: focusCard,
    focusPlace: focusToggle,
  });
};
