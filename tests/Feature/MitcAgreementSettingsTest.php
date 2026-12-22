<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\MitcProfile;
use App\Models\Setting;
use App\Support\MitcHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

require_once __DIR__ . '/../../app/Support/MitcHelper.php';

class MitcAgreementSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function createApplication()
    {
        $basePath = realpath(__DIR__ . '/../../');
        $_ENV['APP_BASE_PATH'] = $basePath;
        putenv('APP_BASE_PATH=' . $basePath);

        spl_autoload_register(function ($class) use ($basePath) {
            if (str_starts_with($class, 'App\\')) {
                $relativeClass = substr($class, 4);
                $file = $basePath . '/app/' . str_replace('\\', '/', $relativeClass) . '.php';
                if (file_exists($file)) {
                    require_once $file;
                }
            }
        }, true, true);

        $app = require $basePath . '/bootstrap/app.php';

        $this->traitsUsedByTest = array_flip(class_uses_recursive(static::class));

        $app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

        $app['config']->set('view.paths', [$basePath . '/resources/views']);

        return $app;
    }

    private function admin(): Admin
    {
        return Admin::create([
            'name' => 'System Admin',
            'email' => 'admin@example.test',
            'role' => 'super_admin',
            'password' => 'Password123!',
        ]);
    }

    public function test_mitc_helper_default_template_contains_all_dynamic_variables(): void
    {
        $template = MitcHelper::getDefaultTemplate();

        $this->assertStringContainsString('{user_name}', $template);
        $this->assertStringContainsString('{fathers_name}', $template);
        $this->assertStringContainsString('{dob}', $template);
        $this->assertStringContainsString('{pan_number}', $template);
        $this->assertStringContainsString('{mobile}', $template);
        $this->assertStringContainsString('{email}', $template);
        $this->assertStringContainsString('{address}', $template);
        $this->assertStringContainsString('{signature}', $template);
        $this->assertStringContainsString('{agreement_date}', $template);
    }

    public function test_mitc_helper_replaces_dynamic_variables_and_aliases(): void
    {
        $customTemplate = "Agreement for {user_name} ({usrname}), Father: {fathers_name} ({father_name}), PAN: {pan_number}, Mobile: {mobile}, Address: {address}, Signature: {signature}, Date: {agreement_date}";

        $replaced = MitcHelper::replaceVariables($customTemplate, [
            'name' => 'Amit Verma',
            'fatherName' => 'Suresh Verma',
            'pan' => 'ABCDE1234F',
            'mobile' => '9876543210',
            'address' => '123 MG Road, Mumbai',
            'agreement_date' => '09 Oct 2026',
            'signature_display' => '[Digitally Signed by Amit Verma]',
        ]);

        $this->assertStringContainsString('Agreement for Amit Verma (Amit Verma)', $replaced);
        $this->assertStringContainsString('Father: Suresh Verma (Suresh Verma)', $replaced);
        $this->assertStringContainsString('PAN: ABCDE1234F', $replaced);
        $this->assertStringContainsString('Mobile: 9876543210', $replaced);
        $this->assertStringContainsString('Address: 123 MG Road, Mumbai', $replaced);
        $this->assertStringContainsString('Signature: [Digitally Signed by Amit Verma]', $replaced);
        $this->assertStringContainsString('Date: 09 Oct 2026', $replaced);
        $this->assertStringNotContainsString('{user_name}', $replaced);
        $this->assertStringNotContainsString('{fathers_name}', $replaced);
    }

    public function test_settings_index_provides_default_mitc_agreement_template_if_empty(): void
    {
        $admin = $this->admin();

        $res = $this->actingAs($admin, 'admin')->getJson('/api/admin/settings');
        $res->assertOk();

        $map = $res->json('data.map');
        $this->assertArrayHasKey('mitc_agreement_template', $map);
        $this->assertNotEmpty($map['mitc_agreement_template']);
        $this->assertStringContainsString('{user_name}', $map['mitc_agreement_template']);
    }

    public function test_admin_can_update_and_persist_mitc_agreement_template(): void
    {
        $admin = $this->admin();

        $customAgreement = "CUSTOM MASTER AGREEMENT\nClient Name: {user_name}\nFather: {fathers_name}\nAddress: {address}\nSigned: {signature}";

        $updateRes = $this->actingAs($admin, 'admin')->post('/api/admin/settings', [
            'settings' => [
                'mitc_agreement_template' => $customAgreement,
            ],
        ]);
        $updateRes->assertOk();

        $this->assertEquals($customAgreement, Setting::get('mitc_agreement_template'));

        // Verify index returns custom template
        $getRes = $this->actingAs($admin, 'admin')->getJson('/api/admin/settings');
        $this->assertEquals($customAgreement, $getRes->json('data.map.mitc_agreement_template'));
    }

    public function test_public_mitc_page_renders_with_mitc_template(): void
    {
        Setting::set('mitc_agreement_template', "TEST AGREEMENT FOR {user_name}");

        $response = $this->get('/mitc');
        $response->assertOk();
        $response->assertSee('TEST AGREEMENT FOR {user_name}', false);
        $response->assertSee('MITC_TEMPLATE_RAW', false);
    }

    public function test_public_mitc_form_submission_generates_and_stores_dynamic_agreement(): void
    {
        Storage::fake('local');

        Setting::set(
            'mitc_agreement_template',
            "MASTER MITC:\nName: {user_name}\nFather: {fathers_name}\nDOB: {dob}\nPAN: {pan_number}\nAddress: {address}\nSignature: {signature}\nDate: {agreement_date}"
        );

        $signatureFile = UploadedFile::fake()->image('signature.png', 100, 50);

        $response = $this->post('/mitc', [
            'name' => 'Rahul Sharma',
            'fatherName' => 'Mahesh Sharma',
            'dob' => '1995-04-12',
            'mobile' => '9811122233',
            'email' => 'rahul@example.test',
            'pan' => 'ABCDE9876Z',
            'address' => 'Flat 402, Sunshine Heights, Pune',
            'signature' => $signatureFile,
            'agreement_preview' => '1',
            'privacy_policy' => '1',
        ]);

        $response->assertRedirect();

        $mitc = MitcProfile::where('email', 'rahul@example.test')->first();
        $this->assertNotNull($mitc);
        $this->assertEquals('Rahul Sharma', $mitc->full_name);
        $this->assertEquals('Mahesh Sharma', $mitc->father_name);
        $this->assertEquals('ABCDE9876Z', $mitc->pan_number);

        // Verify the dynamic agreement was populated and stored
        $this->assertNotNull($mitc->agreement);
        $this->assertStringContainsString('Name: Rahul Sharma', $mitc->agreement);
        $this->assertStringContainsString('Father: Mahesh Sharma', $mitc->agreement);
        $this->assertStringContainsString('PAN: ABCDE9876Z', $mitc->agreement);
        $this->assertStringContainsString('Flat 402, Sunshine Heights, Pune', $mitc->agreement);
        $this->assertStringNotContainsString('{user_name}', $mitc->agreement);
        $this->assertStringNotContainsString('{fathers_name}', $mitc->agreement);
    }
}
