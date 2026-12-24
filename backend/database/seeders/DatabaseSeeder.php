<?php

namespace Database\Seeders;

use App\Models\TypeUser;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = TypeUser::firstOrCreate(['label' => TypeUser::ADMIN]);
        TypeUser::firstOrCreate(['label' => TypeUser::COLLABORATEUR]);

        $user = User::firstOrNew(['email' => env('ADMIN_EMAIL', 'admin@example.com')]);
        $user->fill([
            'name' => 'Demo', 'prenom' => 'Admin', 'cin' => 'DEMO0001',
            'password' => Hash::make(env('ADMIN_PASSWORD', 'admin1234')), 'restraction' => false,
        ]);
        $user->typeUserIdType = $admin->id_type;
        $user->save();

        $this->call(DemoSeeder::class);
    }
}
