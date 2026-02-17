import db from '../database';
import type { Label } from '../../src/shared/types';
import { randomUUID } from 'crypto';

export class LabelRepository {
    getByPlanId(planId: string): Label[] {
        const stmt = db().prepare('SELECT * FROM labels WHERE plan_id = ?');
        return stmt.all(planId) as Label[];
    }

    create(planId: string, name: string, color: string): Label {
        const id = randomUUID();
        const stmt = db().prepare('INSERT INTO labels (id, plan_id, name, color) VALUES (?, ?, ?, ?)');
        stmt.run(id, planId, name, color);
        return { id, plan_id: planId, name, color };
    }

    update(id: string, updates: Partial<Label>): void {
        const fields = Object.keys(updates)
            .filter(key => key !== 'id' && key !== 'plan_id')
            .map(key => `${key} = @${key}`)
            .join(', ');

        if (fields.length === 0) return;

        const stmt = db().prepare(`UPDATE labels SET ${fields} WHERE id = @id`);
        stmt.run({ ...updates, id });
    }

    delete(id: string): void {
        const stmt = db().prepare('DELETE FROM labels WHERE id = ?');
        stmt.run(id);
    }

    getTaskLabels(taskId: string): Label[] {
        const stmt = db().prepare(`
        SELECT l.* FROM labels l
        JOIN task_labels tl ON l.id = tl.label_id
        WHERE tl.task_id = ?
      `);
        return stmt.all(taskId) as Label[];
    }

    addTaskLabel(taskId: string, labelId: string): void {
        const stmt = db().prepare('INSERT OR IGNORE INTO task_labels (task_id, label_id) VALUES (?, ?)');
        stmt.run(taskId, labelId);
    }

    removeTaskLabel(taskId: string, labelId: string): void {
        const stmt = db().prepare('DELETE FROM task_labels WHERE task_id = ? AND label_id = ?');
        stmt.run(taskId, labelId);
    }
}
