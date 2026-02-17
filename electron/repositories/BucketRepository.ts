import db from '../database';
import { Bucket } from '../../src/shared/types';
import { randomUUID } from 'crypto';

export class BucketRepository {
    getById(id: string): Bucket | undefined {
        const stmt = db().prepare('SELECT * FROM buckets WHERE id = ?');
        return stmt.get(id) as Bucket | undefined;
    }

    getByPlanId(planId: string): Bucket[] {
        const stmt = db().prepare('SELECT * FROM buckets WHERE plan_id = ? ORDER BY "order" ASC');
        return stmt.all(planId) as Bucket[];
    }

    create(planId: string, title: string): Bucket {
        const id = randomUUID();
        // Get max order
        const maxOrderStmt = db().prepare('SELECT MAX("order") as maxOrder FROM buckets WHERE plan_id = ?');
        const result = maxOrderStmt.get(planId) as { maxOrder: number };
        const order = (result.maxOrder || 0) + 1;

        const stmt = db().prepare('INSERT INTO buckets (id, plan_id, title, "order") VALUES (?, ?, ?, ?)');
        stmt.run(id, planId, title, order);
        return { id, plan_id: planId, title, order };
    }

    update(id: string, title: string): void {
        const stmt = db().prepare('UPDATE buckets SET title = ? WHERE id = ?');
        stmt.run(title, id);
    }

    delete(id: string): void {
        const stmt = db().prepare('DELETE FROM buckets WHERE id = ?');
        stmt.run(id);
    }

    reorder(bucketOrders: { id: string; order: number }[]): void {
        const updateStmt = db().prepare('UPDATE buckets SET "order" = ? WHERE id = ?');
        const transaction = db().transaction((buckets) => {
            for (const bucket of buckets) {
                updateStmt.run(bucket.order, bucket.id);
            }
        });
        transaction(bucketOrders);
    }
}
