import { NextResponse } from 'next/server';
import { pool } from '@/dbconnect';

export async function GET() {
    try {
        const result = await pool.query('SELECT NOW() AS current_time, current_database() AS db_name');

        return NextResponse.json(
            {
                connected: true,
                message: 'PostgreSQL connected successfully!',
                database: result.rows[0].db_name,
                serverTime: result.rows[0].current_time,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('PostgreSQL Connection Error:', error);

        return NextResponse.json(
            {
                connected: false,
                message: 'Failed to connect to PostgreSQL',
                error: error.message,
            },
            { status: 500 }
        );
    }
}
