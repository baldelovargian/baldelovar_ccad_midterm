<?php

namespace App\Services;

use App\Models\WashPackage;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    /**
     * @return array{packageCount: int, serviceJobCount: int, pendingJobCount: int, unassignedJobCount: int, totalRevenue: int|float|string}
     */
    public function summary(): array
    {
        $jobs = DB::table('service_jobs')
            ->selectRaw(
                'COUNT(*) AS service_job_count, '.
                'SUM(CASE WHEN service_status = ? THEN 1 ELSE 0 END) AS pending_job_count, '.
                'SUM(CASE WHEN service_status = ? AND washer_staff_id IS NULL THEN 1 ELSE 0 END) AS unassigned_job_count, '.
                'COALESCE(SUM(CASE WHEN payment_status = ? THEN grand_total ELSE 0 END), 0) AS total_revenue',
                ['pending', 'pending', 'paid']
            )
            ->first();

        return [
            'packageCount' => WashPackage::count(),
            'serviceJobCount' => (int) $jobs->service_job_count,
            'pendingJobCount' => (int) $jobs->pending_job_count,
            'unassignedJobCount' => (int) $jobs->unassigned_job_count,
            'totalRevenue' => $jobs->total_revenue,
        ];
    }
}
