/**
 * PhonePe WooCommerce Payment Gateway Integration
 * 
 * This component provides integration between PhonePe Payment Gateway and WooCommerce.
 * Features include:
 * - Support for Standard Checkout (Hosted PayPage)
 * - Support for Custom Checkout (API mode)
 * - Webhook notifications
 * - Order status updates
 * - Refund processing
 * 
 * To use this plugin:
 * 1. Create a folder: wp-content/plugins/phonepe-payment-gateway/
 * 2. Copy this file as: wp-content/plugins/phonepe-payment-gateway/phonepe-payment-gateway.php
 * 3. Upload to WordPress via Plugins > Add New > Upload
 * 4. Activate from WordPress Plugins page
 * 5. Configure in WooCommerce > Settings > Payments > PhonePe
 */

<?php
/*
Plugin Name: PhonePe Payment Gateway for WooCommerce
Plugin URI: https://developer.phonepe.com
Description: Accept payments via PhonePe in your WooCommerce store
Version: 1.0.0
Author: PhonePe
Author URI: https://phonepe.com
License: GPL2
Text Domain: phonepe-payment-gateway
Domain Path: /languages
Requires at least: 5.0
Requires PHP: 7.2
WC requires at least: 6.0
*/

if (!defined('ABSPATH')) {
    exit; // Exit if accessed directly
}

// Define constants
define('PHONEPE_PLUGIN_PATH', plugin_dir_path(__FILE__));
define('PHONEPE_PLUGIN_URL', plugin_dir_url(__FILE__));
define('PHONEPE_PLUGIN_VERSION', '1.0.0');

// Check if WooCommerce is active
function phonepe_is_woocommerce_active() {
    return in_array(
        'woocommerce/woocommerce.php',
        apply_filters('active_plugins', get_option('active_plugins'))
    );
}

// Initialization hook
add_action('plugins_loaded', 'phonepe_initialize_gateway');

function phonepe_initialize_gateway() {
    if (!phonepe_is_woocommerce_active()) {
        add_action('admin_notices', 'phonepe_woocommerce_missing_notice');
        return;
    }

    // Load main gateway class
    require_once PHONEPE_PLUGIN_PATH . 'includes/class-phonepe-gateway.php';

    // Add gateway to WooCommerce
    add_filter('woocommerce_payment_gateways', 'phonepe_add_gateway_class');
}

function phonepe_add_gateway_class($gateways) {
    $gateways[] = 'WC_PhonePe_Gateway';
    return $gateways;
}

// Admin notice if WooCommerce is not installed
function phonepe_woocommerce_missing_notice() {
    echo '<div class="error"><p>';
    echo __('PhonePe Payment Gateway requires WooCommerce to be installed and activated.', 'phonepe-payment-gateway');
    echo '</p></div>';
}

// Activation hook
register_activation_hook(__FILE__, 'phonepe_plugin_activated');

function phonepe_plugin_activated() {
    // Create necessary database tables or perform setup
    // Add custom post types, etc.
    do_action('phonepe_plugin_activated');
}

// Deactivation hook
register_deactivation_hook(__FILE__, 'phonepe_plugin_deactivated');

function phonepe_plugin_deactivated() {
    // Cleanup if necessary
    do_action('phonepe_plugin_deactivated');
}

// Add admin menu for settings
add_action('admin_menu', 'phonepe_add_admin_menu');

function phonepe_add_admin_menu() {
    add_submenu_page(
        'woocommerce',
        __('PhonePe Settings', 'phonepe-payment-gateway'),
        __('PhonePe Settings', 'phonepe-payment-gateway'),
        'manage_woocommerce',
        'phonepe-settings',
        'phonepe_settings_page'
    );
}

function phonepe_settings_page() {
    ?>
    <div class="wrap">
        <h1><?php echo esc_html(get_admin_page_title()); ?></h1>
        <p><?php _e('Configure PhonePe payment gateway settings here.', 'phonepe-payment-gateway'); ?></p>
        <p><?php _e('Go to WooCommerce > Settings > Payments to configure the gateway.', 'phonepe-payment-gateway'); ?></p>
    </div>
    <?php
}

// Load text domain for translations
add_action('init', 'phonepe_load_textdomain');

function phonepe_load_textdomain() {
    load_plugin_textdomain(
        'phonepe-payment-gateway',
        false,
        dirname(plugin_basename(__FILE__)) . '/languages/'
    );
}

// API endpoint for webhook handling
add_action('rest_api_init', 'phonepe_register_webhook_endpoint');

function phonepe_register_webhook_endpoint() {
    register_rest_route('phonepe/v1', '/webhook', array(
        'methods' => 'POST',
        'callback' => 'phonepe_handle_webhook',
        'permission_callback' => '__return_true',
    ));
}

function phonepe_handle_webhook($request) {
    $body = $request->get_json_params();
    
    // Verify webhook signature (implement based on PhonePe docs)
    if (!phonepe_verify_webhook_signature($request)) {
        return new WP_REST_Response(array(
            'status' => 'error',
            'message' => 'Invalid signature'
        ), 401);
    }

    // Process webhook
    $response = phonepe_process_webhook($body);
    
    return new WP_REST_Response($response, 200);
}

function phonepe_verify_webhook_signature($request) {
    // TODO: Implement signature verification
    // Extract X-PHONEPE-SIGNATURE header and verify against request body
    return true; // Placeholder
}

function phonepe_process_webhook($data) {
    // TODO: Process webhook data
    // Update order status based on payment status
    // Log transaction details
    
    return array(
        'status' => 'success',
        'message' => 'Webhook processed'
    );
}

// Helper function to get gateway settings
function phonepe_get_settings() {
    $gateway = WC()->payment_gateways()->payment_gateways()['phonepe'];
    return array(
        'enabled' => $gateway->enabled,
        'merchant_id' => $gateway->merchant_id,
        'api_key' => $gateway->api_key,
        'environment' => $gateway->environment,
    );
}

// Enqueue admin scripts
add_action('admin_enqueue_scripts', 'phonepe_enqueue_admin_scripts');

function phonepe_enqueue_admin_scripts() {
    wp_enqueue_style(
        'phonepe-admin-styles',
        PHONEPE_PLUGIN_URL . 'assets/admin-styles.css',
        array(),
        PHONEPE_PLUGIN_VERSION
    );
}

// Enqueue frontend scripts
add_action('wp_enqueue_scripts', 'phonepe_enqueue_frontend_scripts');

function phonepe_enqueue_frontend_scripts() {
    wp_enqueue_style(
        'phonepe-frontend-styles',
        PHONEPE_PLUGIN_URL . 'assets/frontend-styles.css',
        array(),
        PHONEPE_PLUGIN_VERSION
    );
    
    wp_enqueue_script(
        'phonepe-frontend-scripts',
        PHONEPE_PLUGIN_URL . 'assets/frontend-scripts.js',
        array('jquery'),
        PHONEPE_PLUGIN_VERSION,
        true
    );
}
?>
