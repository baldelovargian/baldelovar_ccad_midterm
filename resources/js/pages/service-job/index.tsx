import React from 'react';
import { Head, Link, router } from '@inertiajs/react';

interface ServiceJob {
    id: number;
    vehicle_plate: string;
    vehicle_type: string;
    booking_time: string;
    grand_total: string;
    service_status: string;
    customer?: { name: string };
    wash_package?: { name: string };
    washer_staff?: { name: string };
}

interface Props {
    serviceJobs: {
        data: ServiceJob[];
    };
    filters: {
        search: string;
    };
}

export default function Index({ serviceJobs, filters }: Props) {
    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        router.get(
            '/service-jobs',
            { search: e.target.value },
            { preserveState: true, replace: true }
        );
    };

    return (
        <div className="p-6">
            <Head title="Service Jobs" />

            {/* Header with Back Button */}
            <div className="flex items-center gap-4 mb-4">
                <Link
                    href="/dashboard"
                    className="px-3 py-1.5 text-sm bg-blue-200 hover:bg-blue-300 text-black-800 rounded transition duration-150 ease-in-out flex items-center gap-1"
                >
                    ← Back
                </Link>
                <h1 className="text-2xl font-bold">Service Jobs Schedule</h1>
            </div>

            <input
                type="text"
                placeholder="Search plate or customer..."
                defaultValue={filters.search}
                onChange={handleSearch}
                className="border p-2 rounded mb-4 w-full max-w-xs"
            />

            <table className="w-full border-collapse border border-blue-300">
                <thead>
                    <tr className="bg-blue-100">
                        <th className="border p-2 text-left">Plate No.</th>
                        <th className="border p-2 text-left">Customer</th>
                        <th className="border p-2 text-left">Package</th>
                        <th className="border p-2 text-left">Washer Staff</th>
                        <th className="border p-2 text-left">Booking Time</th>
                        <th className="border p-2 text-left">Total</th>
                        <th className="border p-2 text-left">Status</th>
                    </tr>
                </thead>
                <tbody>
                    {serviceJobs.data.map((job) => (
                        <tr key={job.id}>
                            <td className="border p-2 font-bold">{job.vehicle_plate}</td>
                            <td className="border p-2">{job.customer?.name ?? 'N/A'}</td>
                            <td className="border p-2">{job.wash_package?.name ?? 'N/A'}</td>
                            <td className="border p-2">{job.washer_staff?.name ?? 'Unassigned'}</td>
                            <td className="border p-2">{new Date(job.booking_time).toLocaleString()}</td>
                            <td className="border p-2">${job.grand_total}</td>
                            <td className="border p-2 capitalize">{job.service_status}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}