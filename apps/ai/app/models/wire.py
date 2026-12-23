from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


def is_unset(value: object) -> bool:
    """Keeps a field added after release off the wire, where strict readers reject it."""
    return value is None


class WireModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        validate_by_alias=True,
        validate_by_name=False,
        serialize_by_alias=True,
        extra="forbid",
        frozen=True,
    )
