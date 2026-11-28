"""Contact requests (ui/prompts/14-contact-requests.md)."""
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from ads.models import Ad
from core.preferences import get_preference_choices, get_preference_keys
from profiles.models import LifestyleProfile

from .models import ContactRequest

User = get_user_model()
URL = "/api/contact-requests/"


def make_user(email, complete=True, **fields):
    user = User.objects.create_user(
        email=email, first_name=email.split("@")[0].title(), password="test-pass-123", **fields
    )
    if complete:
        answers = {k: get_preference_choices(k)[0][0] for k in get_preference_keys()}
        LifestyleProfile.objects.create(user=user, **answers)
    return user


def make_ad(owner, ad_type=Ad.AdType.ROOM_AD, **fields):
    return Ad.objects.create(
        owner=owner, ad_type=ad_type, title=fields.pop("title", f"{owner.first_name}'s ad"),
        price_per_month=700, country="UK", city="London", **fields,
    )


class ContactRequestTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.seeker = make_user("seeker@test.dev", phone_number="+44 7700 900001")
        cls.host = make_user("host@test.dev", role="host", phone_number="+44 7700 900002")
        cls.other = make_user("other@test.dev")
        cls.half = make_user("half@test.dev", complete=False)
        cls.room = make_ad(cls.host, age=30)
        cls.seeker_ad = make_ad(cls.seeker, Ad.AdType.LOOKING_FOR_ROOM, age=24)

    def send(self, user, ad):
        self.client.force_authenticate(user)
        return self.client.post(URL, {"ad": ad.id}, format="json")

    # --- create ---

    def test_send_creates_pending_request(self):
        res = self.send(self.seeker, self.room)
        self.assertEqual(res.status_code, 201, res.content)
        body = res.json()
        self.assertEqual(body["status"], "pending")
        self.assertEqual(body["direction"], "sent")
        self.assertIsNone(body["contact"])
        self.assertEqual(body["other_user"]["id"], self.host.id)
        self.assertEqual(body["other_user"]["age"], 30)

    def test_signed_out_is_401(self):
        self.assertEqual(self.client.post(URL, {"ad": self.room.id}).status_code, 401)

    def test_own_ad_is_400(self):
        self.assertEqual(self.send(self.host, self.room).status_code, 400)

    def test_inactive_ad_is_400(self):
        ad = make_ad(self.host, is_active=False, title="Gone")
        self.assertEqual(self.send(self.seeker, ad).status_code, 400)

    def test_duplicate_is_400(self):
        self.send(self.seeker, self.room)
        res = self.send(self.seeker, self.room)
        self.assertEqual(res.status_code, 400)
        self.assertIn("pending", str(res.content))

    def test_incomplete_lifestyle_is_400(self):
        res = self.send(self.half, self.room)
        self.assertEqual(res.status_code, 400)
        self.assertIn("lifestyle", str(res.content))
        self.assertFalse(ContactRequest.objects.exists())

    # --- list ---

    def test_list_shows_both_directions(self):
        self.send(self.seeker, self.room)
        self.client.force_authenticate(self.host)
        [row] = self.client.get(URL).json()
        self.assertEqual(row["direction"], "received")
        self.assertEqual(row["other_user"]["id"], self.seeker.id)
        self.assertEqual(row["other_user"]["age"], 24)
        self.assertEqual(row["requester_ad"]["id"], self.seeker_ad.id)
        self.assertIsNotNone(row["match_percent"])

        self.client.force_authenticate(self.seeker)
        [row] = self.client.get(URL).json()
        self.assertEqual(row["direction"], "sent")
        self.assertIsNone(row["requester_ad"])

    def test_received_pending_first(self):
        old = ContactRequest.objects.create(requester=self.other, ad=self.room)  # received, pending
        ContactRequest.objects.create(requester=self.host, ad=self.seeker_ad)  # sent by host, newer
        self.client.force_authenticate(self.host)
        rows = self.client.get(URL).json()
        self.assertEqual(rows[0]["id"], old.id)

    def test_third_user_sees_nothing(self):
        self.send(self.seeker, self.room)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(URL).json(), [])

    # --- accept / decline ---

    def test_only_recipient_can_answer(self):
        req = ContactRequest.objects.create(requester=self.seeker, ad=self.room)
        for user, code in [(self.seeker, 403), (self.other, 404)]:
            self.client.force_authenticate(user)
            self.assertEqual(self.client.post(f"{URL}{req.id}/accept/").status_code, code)
        req.refresh_from_db()
        self.assertEqual(req.status, "pending")

    def test_accept_reveals_contact_both_ways(self):
        req = ContactRequest.objects.create(requester=self.seeker, ad=self.room)
        self.client.force_authenticate(self.host)
        res = self.client.post(f"{URL}{req.id}/accept/")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(res.json()["status"], "accepted")
        self.assertEqual(
            res.json()["contact"], {"email": "seeker@test.dev", "phone_number": "+44 7700 900001"}
        )

        self.client.force_authenticate(self.seeker)
        [row] = self.client.get(URL).json()
        self.assertEqual(row["contact"]["email"], "host@test.dev")

        ad = self.client.get(f"/api/ads/{self.room.id}/").json()
        self.assertEqual(ad["contact_request"], {"id": req.id, "status": "accepted"})
        self.assertEqual(ad["owner_contact"]["phone_number"], "+44 7700 900002")

    def test_answer_only_once(self):
        req = ContactRequest.objects.create(requester=self.seeker, ad=self.room)
        self.client.force_authenticate(self.host)
        self.assertEqual(self.client.post(f"{URL}{req.id}/decline/").status_code, 200)
        self.assertEqual(self.client.post(f"{URL}{req.id}/accept/").status_code, 400)

    def test_decline_is_final(self):
        req = ContactRequest.objects.create(requester=self.seeker, ad=self.room)
        req.respond(ContactRequest.Status.DECLINED)
        res = self.send(self.seeker, self.room)
        self.assertEqual(res.status_code, 400)
        self.client.force_authenticate(self.seeker)
        ad = self.client.get(f"/api/ads/{self.room.id}/").json()
        self.assertEqual(ad["contact_request"]["status"], "declined")
        self.assertIsNone(ad["owner_contact"])

    def test_ad_detail_hides_contact_until_accepted(self):
        self.client.force_authenticate(self.seeker)
        ad = self.client.get(f"/api/ads/{self.room.id}/").json()
        self.assertIsNone(ad["contact_request"])
        self.assertIsNone(ad["owner_contact"])
        self.assertNotIn("email", ad["owner"])
        self.send(self.seeker, self.room)
        ad = self.client.get(f"/api/ads/{self.room.id}/").json()
        self.assertEqual(ad["contact_request"]["status"], "pending")
        self.assertIsNone(ad["owner_contact"])


class PublicProfileTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.seeker = make_user("seeker@test.dev", phone_number="+44 7700 900001")
        cls.host = make_user("host@test.dev", role="host")
        cls.other = make_user("other@test.dev")
        cls.room = make_ad(cls.host)

    def url(self, user_id):
        return f"/api/auth/{user_id}/public/"

    def test_public_profile_without_contact(self):
        self.client.force_authenticate(self.other)
        res = self.client.get(self.url(self.host.id))
        self.assertEqual(res.status_code, 200, res.content)
        body = res.json()
        self.assertIsNone(body["contact"])
        self.assertNotIn("email", body)
        self.assertEqual([a["id"] for a in body["ads"]], [self.room.id])
        self.assertEqual(set(body["lifestyle"]), set(get_preference_keys()))

    def test_contact_after_accept_both_directions(self):
        ContactRequest.objects.create(requester=self.seeker, ad=self.room, status="accepted")
        self.client.force_authenticate(self.host)
        self.assertEqual(self.client.get(self.url(self.seeker.id)).json()["contact"]["email"], "seeker@test.dev")
        self.client.force_authenticate(self.seeker)
        self.assertEqual(self.client.get(self.url(self.host.id)).json()["contact"]["email"], "host@test.dev")
        self.client.force_authenticate(self.other)
        self.assertIsNone(self.client.get(self.url(self.seeker.id)).json()["contact"])

    def test_pending_request_shares_nothing(self):
        ContactRequest.objects.create(requester=self.seeker, ad=self.room)
        self.client.force_authenticate(self.host)
        self.assertIsNone(self.client.get(self.url(self.seeker.id)).json()["contact"])

    def test_unknown_and_staff_are_404(self):
        staff = make_user("staff@test.dev", is_staff=True)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(self.url(99999)).status_code, 404)
        self.assertEqual(self.client.get(self.url(staff.id)).status_code, 404)

    def test_signed_out_is_401(self):
        self.assertEqual(self.client.get(self.url(self.host.id)).status_code, 401)


class PhoneAndAccountTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.me = make_user("me@test.dev")
        cls.other = make_user("other@test.dev")

    def test_phone_validation(self):
        self.client.force_authenticate(self.me)
        for value, ok in [
            ("+44 7700 900123", True), ("(020) 7946-0018", True), ("", True),
            ("12345", False), ("call me", False), ("+44 7700 900123 ext 4", False),
        ]:
            res = self.client.patch("/api/auth/me/", {"phone_number": value}, format="json")
            self.assertEqual(res.status_code == 200, ok, (value, res.content))

    def test_phone_is_trimmed(self):
        self.client.force_authenticate(self.me)
        res = self.client.patch("/api/auth/me/", {"phone_number": "  +44 7700 900123 "}, format="json")
        self.assertEqual(res.json()["phone_number"], "+44 7700 900123")

    def test_cannot_change_or_delete_someone_else(self):
        self.client.force_authenticate(self.me)
        url = f"/api/auth/{self.other.id}/"
        self.assertEqual(self.client.patch(url, {"phone_number": "+44 7700 900999"}, format="json").status_code, 404)
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.other.refresh_from_db()
        self.assertEqual(self.other.phone_number, "")
        self.assertTrue(User.objects.filter(pk=self.other.pk).exists())
