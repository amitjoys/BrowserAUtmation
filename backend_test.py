#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Smart Web Helper
Tests all backend APIs including the new Analytics endpoints
"""

import requests
import json
import time
from datetime import datetime
from typing import Dict, Any, Optional

class SmartWebHelperTester:
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip('/')
        self.session = requests.Session()
        self.session.max_redirects = 5  # Allow redirects
        self.auth_token = None
        self.user_data = None
        self.test_results = []
        
    def log_test(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat(),
            "response_data": response_data
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        
    def test_health_check(self):
        """Test basic health endpoints"""
        try:
            # Test root endpoint
            response = self.session.get(f"{self.base_url}/api/")
            if response.status_code == 200:
                data = response.json()
                self.log_test("Root API Endpoint", True, f"Status: {data.get('status', 'operational')}")
            else:
                self.log_test("Root API Endpoint", False, f"Status code: {response.status_code}")
                
            # Test health endpoint
            response = self.session.get(f"{self.base_url}/api/health")
            if response.status_code == 200:
                data = response.json()
                self.log_test("Health Check", True, f"Status: {data.get('status', 'unknown')}")
            else:
                self.log_test("Health Check", False, f"Status code: {response.status_code}")
                
        except Exception as e:
            self.log_test("Health Check", False, f"Exception: {str(e)}")
    
    def test_authentication(self):
        """Test authentication endpoints"""
        try:
            # First try to register a test user
            register_data = {
                "email": "testuser@smartwebhelper.com",
                "password": "testpassword123",
                "full_name": "Test User"
            }
            
            register_response = self.session.post(
                f"{self.base_url}/api/auth/register",
                json=register_data,
                headers={"Content-Type": "application/json"}
            )
            
            if register_response.status_code == 200:
                reg_data = register_response.json()
                self.auth_token = reg_data.get("access_token")
                self.user_data = reg_data.get("user")
                
                # Set authorization header for future requests
                self.session.headers.update({
                    "Authorization": f"Bearer {self.auth_token}"
                })
                
                self.log_test("User Registration", True, 
                            f"User: {self.user_data.get('email')} | ID: {self.user_data.get('user_id')}")
            else:
                # If registration fails (user might exist), try login
                login_data = {
                    "email": "testuser@smartwebhelper.com",
                    "password": "testpassword123"
                }
                
                response = self.session.post(
                    f"{self.base_url}/api/auth/login",
                    json=login_data,
                    headers={"Content-Type": "application/json"}
                )
                
                if response.status_code == 200:
                    data = response.json()
                    self.auth_token = data.get("access_token")
                    self.user_data = data.get("user")
                    
                    # Set authorization header for future requests
                    self.session.headers.update({
                        "Authorization": f"Bearer {self.auth_token}"
                    })
                    
                    self.log_test("User Login", True, 
                                f"User: {self.user_data.get('email')} | ID: {self.user_data.get('user_id')}")
                else:
                    self.log_test("User Login", False, 
                                f"Status: {response.status_code} | Response: {response.text}")
                    return
            
            # Test /me endpoint if we have a token
            if self.auth_token:
                me_response = self.session.get(f"{self.base_url}/api/auth/me")
                if me_response.status_code == 200:
                    me_data = me_response.json()
                    self.log_test("Get Current User", True, f"User ID: {me_data.get('user_id')}")
                else:
                    self.log_test("Get Current User", False, f"Status: {me_response.status_code}")
                
        except Exception as e:
            self.log_test("Authentication", False, f"Exception: {str(e)}")
    
    def test_automations_api(self):
        """Test automations endpoints"""
        if not self.auth_token:
            self.log_test("Automations API", False, "No auth token available")
            return
            
        try:
            # Test list automations (with trailing slash to avoid redirect)
            response = self.session.get(f"{self.base_url}/api/automations/")
            if response.status_code == 200:
                automations = response.json()
                self.log_test("List Automations", True, f"Found {len(automations)} automations")
                
                # Test create automation
                test_automation = {
                    "name": "Test Automation",
                    "description": "Test automation for API testing",
                    "target_url": "https://example.com",
                    "steps": [
                        {
                            "type": "click",
                            "selector": "#test-button",
                            "description": "Click test button"
                        }
                    ],
                    "tags": ["test", "api-test"]
                }
                
                create_response = self.session.post(
                    f"{self.base_url}/api/automations/",
                    json=test_automation
                )
                
                if create_response.status_code == 200:
                    created_auto = create_response.json()
                    automation_id = created_auto.get("automation_id")
                    self.log_test("Create Automation", True, f"Created automation: {automation_id}")
                    
                    # Test get specific automation
                    get_response = self.session.get(f"{self.base_url}/api/automations/{automation_id}")
                    if get_response.status_code == 200:
                        self.log_test("Get Automation", True, f"Retrieved automation: {automation_id}")
                    else:
                        self.log_test("Get Automation", False, f"Status: {get_response.status_code}")
                        
                else:
                    self.log_test("Create Automation", False, f"Status: {create_response.status_code}")
                    
            else:
                self.log_test("List Automations", False, f"Status: {response.status_code}")
                
        except Exception as e:
            self.log_test("Automations API", False, f"Exception: {str(e)}")
    
    def test_recordings_api(self):
        """Test recordings endpoints"""
        if not self.auth_token:
            self.log_test("Recordings API", False, "No auth token available")
            return
            
        try:
            # Test list recordings (with trailing slash to avoid redirect)
            response = self.session.get(f"{self.base_url}/api/recordings/")
            if response.status_code == 200:
                recordings = response.json()
                self.log_test("List Recordings", True, f"Found {len(recordings)} recordings")
                
                # Test create recording
                test_recording = {
                    "name": "Test Recording",
                    "url": "https://example.com",
                    "actions": [
                        {
                            "type": "click",
                            "selector": "#test-element",
                            "timestamp": int(time.time() * 1000)
                        }
                    ],
                    "metadata": {
                        "browser": "Chrome",
                        "duration": 5000
                    }
                }
                
                create_response = self.session.post(
                    f"{self.base_url}/api/recordings/",
                    json=test_recording
                )
                
                if create_response.status_code == 200:
                    created_rec = create_response.json()
                    recording_id = created_rec.get("recording_id")
                    self.log_test("Create Recording", True, f"Created recording: {recording_id}")
                    
                    # Test get specific recording
                    get_response = self.session.get(f"{self.base_url}/api/recordings/{recording_id}")
                    if get_response.status_code == 200:
                        self.log_test("Get Recording", True, f"Retrieved recording: {recording_id}")
                    else:
                        self.log_test("Get Recording", False, f"Status: {get_response.status_code}")
                        
                else:
                    self.log_test("Create Recording", False, f"Status: {create_response.status_code}")
                    
            else:
                self.log_test("List Recordings", False, f"Status: {response.status_code}")
                
        except Exception as e:
            self.log_test("Recordings API", False, f"Exception: {str(e)}")
    
    def test_analytics_api(self):
        """Test analytics endpoints - NEW FEATURE"""
        if not self.auth_token:
            self.log_test("Analytics API", False, "No auth token available")
            return
            
        try:
            # Test POST /api/analytics - Log analytics event
            test_event = {
                "event": "automation_completed",
                "data": {
                    "automation_id": "test-automation-123",
                    "success": True,
                    "execution_time": 2500,
                    "steps_completed": 5
                },
                "timestamp": int(time.time() * 1000),
                "browser": "Chrome"
            }
            
            response = self.session.post(
                f"{self.base_url}/api/analytics/",
                json=test_event
            )
            
            if response.status_code == 200:
                event_data = response.json()
                event_id = event_data.get("event_id")
                self.log_test("Log Analytics Event", True, 
                            f"Event logged: {event_id} | Event: {event_data.get('event')}")
                
                # Log another event for testing stats
                test_event2 = {
                    "event": "recording_started",
                    "data": {
                        "url": "https://example.com",
                        "browser": "Chrome"
                    },
                    "timestamp": int(time.time() * 1000),
                    "browser": "Chrome"
                }
                
                self.session.post(f"{self.base_url}/api/analytics/", json=test_event2)
                
            else:
                self.log_test("Log Analytics Event", False, 
                            f"Status: {response.status_code} | Response: {response.text}")
            
            # Test GET /api/analytics/stats - Get user statistics
            stats_response = self.session.get(f"{self.base_url}/api/analytics/stats")
            
            if stats_response.status_code == 200:
                stats_data = stats_response.json()
                self.log_test("Get Analytics Stats", True, 
                            f"Automations: {stats_data.get('total_automations')} | "
                            f"Recordings: {stats_data.get('total_recordings')} | "
                            f"Executions: {stats_data.get('total_executions')} | "
                            f"Success Rate: {stats_data.get('success_rate')}%")
            else:
                self.log_test("Get Analytics Stats", False, 
                            f"Status: {stats_response.status_code}")
            
            # Test GET /api/analytics/events - Get analytics events
            events_response = self.session.get(f"{self.base_url}/api/analytics/events")
            
            if events_response.status_code == 200:
                events_data = events_response.json()
                events_count = events_data.get("count", 0)
                self.log_test("Get Analytics Events", True, f"Found {events_count} events")
                
                # Test with event type filter
                filtered_response = self.session.get(
                    f"{self.base_url}/api/analytics/events?event_type=automation_completed"
                )
                if filtered_response.status_code == 200:
                    filtered_data = filtered_response.json()
                    filtered_count = filtered_data.get("count", 0)
                    self.log_test("Get Filtered Analytics Events", True, 
                                f"Found {filtered_count} automation_completed events")
                else:
                    self.log_test("Get Filtered Analytics Events", False, 
                                f"Status: {filtered_response.status_code}")
                    
            else:
                self.log_test("Get Analytics Events", False, 
                            f"Status: {events_response.status_code}")
                
        except Exception as e:
            self.log_test("Analytics API", False, f"Exception: {str(e)}")
    
    def test_database_persistence(self):
        """Test data persistence by creating and retrieving data"""
        if not self.auth_token:
            self.log_test("Database Persistence", False, "No auth token available")
            return
            
        try:
            # Create a test automation and verify it persists
            test_automation = {
                "name": "Persistence Test Automation",
                "description": "Testing database persistence",
                "target_url": "https://test-persistence.com",
                "steps": [{"type": "wait", "duration": 1000}],
                "tags": ["persistence-test"]
            }
            
            create_response = self.session.post(
                f"{self.base_url}/api/automations/",
                json=test_automation
            )
            
            if create_response.status_code == 200:
                automation_data = create_response.json()
                automation_id = automation_data.get("automation_id")
                
                # Wait a moment then retrieve it
                time.sleep(1)
                
                get_response = self.session.get(f"{self.base_url}/api/automations/{automation_id}")
                if get_response.status_code == 200:
                    retrieved_data = get_response.json()
                    if retrieved_data.get("name") == test_automation["name"]:
                        self.log_test("Database Persistence", True, 
                                    f"Data persisted correctly for automation: {automation_id}")
                    else:
                        self.log_test("Database Persistence", False, 
                                    "Retrieved data doesn't match created data")
                else:
                    self.log_test("Database Persistence", False, 
                                f"Failed to retrieve created automation: {get_response.status_code}")
            else:
                self.log_test("Database Persistence", False, 
                            f"Failed to create test automation: {create_response.status_code}")
                
        except Exception as e:
            self.log_test("Database Persistence", False, f"Exception: {str(e)}")
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Smart Web Helper Backend API Tests")
        print(f"📍 Base URL: {self.base_url}")
        print("=" * 60)
        
        # Run tests in order
        self.test_health_check()
        self.test_authentication()
        self.test_automations_api()
        self.test_recordings_api()
        self.test_analytics_api()  # NEW - Focus on analytics
        self.test_database_persistence()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        failed = len(self.test_results) - passed
        
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"📈 Success Rate: {(passed/len(self.test_results)*100):.1f}%")
        
        if failed > 0:
            print("\n🔍 FAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"  ❌ {result['test']}: {result['details']}")
        
        print("\n🎯 ANALYTICS API FOCUS:")
        analytics_tests = [r for r in self.test_results if "Analytics" in r["test"]]
        analytics_passed = sum(1 for r in analytics_tests if r["success"])
        print(f"  Analytics Tests: {analytics_passed}/{len(analytics_tests)} passed")
        
        return failed == 0

def main():
    """Main test execution"""
    # Use the production URL from the review request
    base_url = "https://browser-skill-bot.preview.emergentagent.com"
    
    tester = SmartWebHelperTester(base_url)
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All tests passed! Backend APIs are working correctly.")
    else:
        print("\n⚠️  Some tests failed. Check the details above.")
    
    return success

if __name__ == "__main__":
    main()