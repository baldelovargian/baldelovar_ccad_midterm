<?php

namespace App\Notifications;

use App\Models\ServiceJob;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class BookingAssignedNotification extends Notification
{
    use Queueable;

    public function __construct(private readonly ServiceJob $serviceJob) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'service_job_id' => $this->serviceJob->id,
            'vehicle_plate' => $this->serviceJob->vehicle_plate,
            'vehicle_type' => $this->serviceJob->vehicle_type,
            'booking_time' => $this->serviceJob->booking_time->toIso8601String(),
            'message' => "A wash appointment for {$this->serviceJob->vehicle_plate} has been assigned to you.",
        ];
    }
}
