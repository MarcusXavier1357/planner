import db from '../database';
import type { ChecklistItem } from '../../src/shared/types';
import { randomUUID } from 'crypto';

export class ChecklistRepository {
    getByTaskId(taskId: string): ChecklistItem[] {
        const stmt = db().prepare('SELECT * FROM checklist_items WHERE task_id = ? ORDER BY "order" ASC');
        return stmt.all(taskId) as ChecklistItem[];
    }

    create(taskId: string, title: string): ChecklistItem {
        const id = randomUUID();
        // Get max order
        const maxOrderStmt = db().prepare('SELECT MAX("order") as maxOrder FROM checklist_items WHERE task_id = ?');
        const result = maxOrderStmt.get(taskId) as { maxOrder: number };
        const order = (result.maxOrder || 0) + 1;

        const stmt = db().prepare('INSERT INTO checklist_items (id, task_id, title, "order", completed) VALUES (?, ?, ?, ?, 0)');
        stmt.run(id, taskId, title, order);
        return { id, task_id: taskId, title, order, completed: false };
    }

    update(id: string, updates: Partial<ChecklistItem>): void {
        const fields = Object.keys(updates)
            .filter(key => key !== 'id' && key !== 'task_id')
            .map(key => `"${key}" = @${key}`)
            .join(', ');

        if (fields.length === 0) return;

        const stmt = db().prepare(`UPDATE checklist_items SET ${fields} WHERE id = @id`);
        stmt.run({ ...updates, id });
    }

    delete(id: string): void {
        const stmt = db().prepare('DELETE FROM checklist_items WHERE id = ?');
        stmt.run(id);
    }

    toggle(id: string, completed: boolean): void {
        const stmt = db().prepare('UPDATE checklist_items SET completed = ? WHERE id = ?');
        stmt.run(completed ? 1 : 0, id);
    }
}
