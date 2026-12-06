<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('aywise:create-owner', function () {
    $name = $this->ask('Nama pemilik');
    $email = strtolower((string) $this->ask('Email login'));
    $password = $this->secret('Password login (minimal 8 karakter)');

    $validator = Validator::make(compact('name', 'email', 'password'), [
        'name' => ['required', 'string', 'max:100'],
        'email' => ['required', 'email', 'max:150', 'unique:users,email'],
        'password' => ['required', 'string', 'min:8'],
    ]);

    if ($validator->fails()) {
        $this->error($validator->errors()->first());
        return 1;
    }

    User::create(['name' => $name, 'email' => $email, 'password' => Hash::make($password)]);
    $this->info("Akun pemilik {$email} berhasil dibuat.");
    return 0;
})->purpose('Create the AYA Tailor owner account interactively');
